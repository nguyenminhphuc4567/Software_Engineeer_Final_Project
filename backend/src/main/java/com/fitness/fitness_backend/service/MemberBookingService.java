package com.fitness.fitness_backend.service;

import java.time.Duration;
import java.time.OffsetDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.fitness.fitness_backend.dto.response.CancelBookingResponse;
import com.fitness.fitness_backend.entity.AuditAction;
import com.fitness.fitness_backend.entity.Booking;
import com.fitness.fitness_backend.entity.BookingStatus;
import com.fitness.fitness_backend.entity.Membership;
import com.fitness.fitness_backend.entity.PtSchedule;
import com.fitness.fitness_backend.repository.BookingRepository;
import com.fitness.fitness_backend.repository.MembershipRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class MemberBookingService {
	private static final List<BookingStatus> ACTIVE = List.of(BookingStatus.PENDING, BookingStatus.CONFIRMED);
	private final BookingRepository bookings;
	private final MembershipRepository memberships;
	private final AuditService audit;

	@Transactional
	public CancelBookingResponse cancel(long bookingId, long memberId) {
		Booking booking = bookings.findByIdForUpdate(bookingId)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy lịch tập."));
		if (!memberIdEquals(booking, memberId)) {
			throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy lịch tập.");
		}
		if (!ACTIVE.contains(booking.getStatus())) {
			throw new ResponseStatusException(HttpStatus.CONFLICT, "Lịch tập này không thể hủy.");
		}
		OffsetDateTime now = OffsetDateTime.now(PtSchedule.GYM_ZONE);
		if (!booking.getStartTime().isAfter(now)) {
			throw new ResponseStatusException(HttpStatus.CONFLICT, "Buổi tập đã bắt đầu, vui lòng liên hệ nhân viên.");
		}

		Map<String, Object> before = snapshot(booking);
		boolean refund = Duration.between(now, booking.getStartTime()).toHours() >= 2;
		int remaining;
		if (refund) {
			Membership membership = memberships.findByIdForUpdate(booking.getMembershipId())
					.orElseThrow(() -> new ResponseStatusException(HttpStatus.CONFLICT, "Không tìm thấy gói tập của lịch này."));
			audit.bindActorForTriggers();
			membership.setRemainingSessions(membership.getRemainingSessions() + 1);
			remaining = membership.getRemainingSessions();
			booking.setRefunded(true);
		} else {
			remaining = memberships.findById(booking.getMembershipId()).map(Membership::getRemainingSessions).orElse(0);
		}
		booking.setStatus(BookingStatus.CANCELLED);
		booking.setCancelReason("Hủy bởi hội viên");
		audit.logChange("booking", booking.getId(), AuditAction.UPDATE, before, snapshot(booking));
		return new CancelBookingResponse(booking.getId(), booking.getCode(), booking.getStatus(), refund ? 1 : 0, remaining);
	}

	private static boolean memberIdEquals(Booking booking, long memberId) {
		return booking.getMember() != null && booking.getMember().getId().equals(memberId);
	}

	private static Map<String, Object> snapshot(Booking booking) {
		Map<String, Object> values = new LinkedHashMap<>();
		values.put("status", booking.getStatus());
		values.put("cancel_reason", booking.getCancelReason());
		values.put("refunded", booking.isRefunded());
		return values;
	}
}
