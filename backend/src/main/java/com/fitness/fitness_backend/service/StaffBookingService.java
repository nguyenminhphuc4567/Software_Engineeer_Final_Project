package com.fitness.fitness_backend.service;

import java.util.EnumSet;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Set;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.fitness.fitness_backend.dto.response.CancelBookingResponse;
import com.fitness.fitness_backend.entity.AuditAction;
import com.fitness.fitness_backend.entity.Booking;
import com.fitness.fitness_backend.entity.BookingStatus;
import com.fitness.fitness_backend.entity.Membership;
import java.util.List;
import com.fitness.fitness_backend.dto.response.BookingDetailsDto;
import com.fitness.fitness_backend.repository.BookingRepository;
import com.fitness.fitness_backend.repository.BookingViewRepository;
import com.fitness.fitness_backend.repository.MembershipRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class StaffBookingService {

	/** Chỉ booking đang "sống" mới hủy được. createBooking trừ buổi ngay từ PENDING nên cả hai đều hoàn buổi. */
	private static final Set<BookingStatus> CANCELLABLE =
			EnumSet.of(BookingStatus.PENDING, BookingStatus.CONFIRMED);

	private final BookingRepository bookingRepository;
	private final MembershipRepository membershipRepository;
	private final BookingViewRepository bookingViewRepository;
	private final AuditService auditService;

	@Transactional
	public List<BookingDetailsDto> getAllBookings() {
		return bookingViewRepository.findAll();
	}

	public CancelBookingResponse cancelBooking(Long bookingId, String reason) {
		// Khóa booking trước, rồi mới khóa membership (createBooking khóa slot rồi membership: không vòng chờ).
		Booking booking = bookingRepository.findByIdForUpdate(bookingId)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy booking " + bookingId));

		if (!CANCELLABLE.contains(booking.getStatus())) {
			throw new ResponseStatusException(HttpStatus.CONFLICT,
					"Không thể hủy booking đang ở trạng thái " + booking.getStatus());
		}

		Map<String, Object> bookingBefore = bookingSnapshot(booking);

		booking.setStatus(BookingStatus.CANCELLED);
		booking.setCancelReason(reason.trim());

		Membership membership = membershipRepository.findByIdForUpdate(booking.getMembershipId())
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.CONFLICT,
						"Không tìm thấy membership " + booking.getMembershipId() + " của booking"));

		int refunded = 0;
		// Cờ refunded là chốt chặn chống hoàn buổi hai lần. DB còn ck_mm_remaining (remaining <= total) làm lưới an toàn.
		if (!booking.isRefunded()) {
			// Trigger trg_audit_membership của V1 tự ghi log thay đổi remaining_pt_sessions, chỉ cần báo ai thao tác.
			auditService.bindActorForTriggers();
			membership.setRemainingSessions(membership.getRemainingSessions() + 1);
			booking.setRefunded(true);
			refunded = 1;
		}

		auditService.logChange("booking", booking.getId(), AuditAction.UPDATE,
				bookingBefore, bookingSnapshot(booking));

		return new CancelBookingResponse(booking.getId(), booking.getCode(),
				booking.getStatus(), refunded, membership.getRemainingSessions());
	}

	private Map<String, Object> bookingSnapshot(Booking b) {
		Map<String, Object> m = new LinkedHashMap<>();
		m.put("status", b.getStatus());
		m.put("cancel_reason", b.getCancelReason());
		m.put("refunded", b.isRefunded());
		return m;
	}
}
