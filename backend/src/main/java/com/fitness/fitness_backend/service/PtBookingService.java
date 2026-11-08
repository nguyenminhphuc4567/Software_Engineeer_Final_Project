package com.fitness.fitness_backend.service;

import java.time.OffsetDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.fitness.fitness_backend.dto.request.PtBookingDecisionRequest;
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
public class PtBookingService {
	private final BookingRepository bookings;
	private final MembershipRepository memberships;
	private final AuditService audit;

	@Transactional
	public void confirm(long bookingId, long ptId, PtBookingDecisionRequest request) {
		Booking booking = getOwnedPending(bookingId, ptId);
		Map<String, Object> before = snapshot(booking);
		String message = clean(request == null ? null : request.message(), 500);
		booking.setPtMessage(message);
		booking.setStatus(BookingStatus.CONFIRMED);
		audit.logChange("booking", booking.getId(), AuditAction.UPDATE, before, snapshot(booking));
	}

	@Transactional
	public void reject(long bookingId, long ptId, PtBookingDecisionRequest request) {
		Booking booking = getOwnedPending(bookingId, ptId);
		String reason = clean(request == null ? null : request.reason(), 500);
		if (reason == null) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Vui lòng chọn lý do từ chối.");
		}
		Map<String, Object> before = snapshot(booking);
		Membership membership = memberships.findByIdForUpdate(booking.getMembershipId())
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.CONFLICT, "Không tìm thấy gói tập của lịch này."));
		audit.bindActorForTriggers();
		membership.setRemainingSessions(membership.getRemainingSessions() + 1);
		booking.setRejectReason(reason);
		booking.setRefunded(true);
		booking.setStatus(BookingStatus.REJECTED);
		audit.logChange("booking", booking.getId(), AuditAction.UPDATE, before, snapshot(booking));
	}

	@Transactional
	public void complete(long bookingId, long ptId) {
		Booking booking = bookings.findByIdForUpdate(bookingId)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy booking."));
		if (!booking.getPt().getId().equals(ptId)) {
			throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy booking.");
		}
		if (booking.getStatus() != BookingStatus.CONFIRMED) {
			throw new ResponseStatusException(HttpStatus.CONFLICT, "Chỉ lịch đã xác nhận mới được đánh dấu hoàn thành.");
		}
		if (booking.getEndTime().isAfter(OffsetDateTime.now(PtSchedule.GYM_ZONE))) {
			throw new ResponseStatusException(HttpStatus.CONFLICT, "Buổi tập chưa kết thúc.");
		}
		Map<String, Object> before = snapshot(booking);
		booking.setStatus(BookingStatus.COMPLETED);
		audit.logChange("booking", booking.getId(), AuditAction.UPDATE, before, snapshot(booking));
	}

	private Booking getOwnedPending(long bookingId, long ptId) {
		Booking booking = bookings.findByIdForUpdate(bookingId)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy booking."));
		if (!booking.getPt().getId().equals(ptId)) {
			throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy booking.");
		}
		if (booking.getStatus() != BookingStatus.PENDING) {
			throw new ResponseStatusException(HttpStatus.CONFLICT, "Booking này không còn ở trạng thái chờ xác nhận.");
		}
		return booking;
	}

	private static String clean(String value, int max) {
		if (value == null || value.isBlank()) return null;
		String clean = value.trim();
		if (clean.length() > max) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Nội dung tối đa " + max + " ký tự.");
		return clean;
	}

	private static Map<String, Object> snapshot(Booking booking) {
		Map<String, Object> values = new LinkedHashMap<>();
		values.put("status", booking.getStatus());
		values.put("pt_message", booking.getPtMessage());
		values.put("reject_reason", booking.getRejectReason());
		values.put("refunded", booking.isRefunded());
		return values;
	}
}
