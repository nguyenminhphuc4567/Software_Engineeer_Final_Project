package com.fitness.fitness_backend.service;

import java.time.OffsetDateTime;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fitness.fitness_backend.dto.request.BookingRequest;
import com.fitness.fitness_backend.entity.Booking;
import com.fitness.fitness_backend.entity.BookingStatus;
import com.fitness.fitness_backend.entity.Membership;
import com.fitness.fitness_backend.entity.PtSchedule;
import com.fitness.fitness_backend.entity.User;
import com.fitness.fitness_backend.repository.BookingRepository;
import com.fitness.fitness_backend.repository.MembershipRepository;
import com.fitness.fitness_backend.repository.PtScheduleRepository;
import com.fitness.fitness_backend.repository.PtStatusRepository;
import com.fitness.fitness_backend.repository.UserRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class BookingService {

	private static final int NOTE_MAX = 500;

	private static final List<BookingStatus> ACTIVE = List.of(BookingStatus.PENDING, BookingStatus.CONFIRMED);

	private final UserRepository userRepository;

	private final PtScheduleRepository ptScheduleRepository;

	private final MembershipRepository membershipRepository;

	private final BookingRepository bookingRepository;

	private final PtStatusRepository ptStatusRepository;

	@Transactional(rollbackFor = Exception.class)
	public Booking createBooking(BookingRequest request, Long memberId) {
		if (request == null || memberId == null) {
			throw new BookingException("Thiếu thông tin đặt lịch.");
		}
		if (request.getScheduleId() == null || request.getPtId() == null || request.getMembershipId() == null) {
			throw new BookingException("Thiếu khung giờ, huấn luyện viên hoặc gói tập.");
		}
		String note = request.getNote() == null ? null : request.getNote().trim();
		if (note != null && note.isEmpty()) {
			note = null;
		}
		if (note != null && note.length() > NOTE_MAX) {
			throw new BookingException("Ghi chú tối đa " + NOTE_MAX + " ký tự.");
		}

		User member = userRepository.findById(memberId)
				.orElseThrow(() -> new BookingException("Không tìm thấy hội viên."));

		PtSchedule slot = ptScheduleRepository
				.findByIdAndPtIdForUpdate(request.getScheduleId(), request.getPtId())
				.orElseThrow(() -> new BookingException("Không tìm thấy khung giờ của huấn luyện viên này."));

		if (!ptStatusRepository.findActive(request.getPtId()).orElse(false)) {
			throw new BookingException("Huấn luyện viên này hiện không nhận lịch.");
		}

		if (slot.isBlocked()) {
			throw new BookingException("Khung giờ này không còn khả dụng.");
		}

		OffsetDateTime now = OffsetDateTime.now(PtSchedule.GYM_ZONE);
		if (slot.startAt().isBefore(now)) {
			throw new BookingException("Khung giờ này đã qua. Vui lòng chọn giờ khác.");
		}

		if (bookingRepository.existsBySchedule_IdAndStatusIn(slot.getId(), ACTIVE)) {
			throw new BookingException("Khung giờ vừa được người khác đặt hoặc không còn khả dụng. Vui lòng chọn khung giờ khác.");
		}
		if (!bookingRepository.findActiveOverlappingByMember(memberId, slot.startAt(), slot.endAt(), null).isEmpty()) {
			throw new BookingException("Bạn đã có một lịch tập khác vào khung giờ này.");
		}

		Membership membership = membershipRepository.findByIdForUpdate(request.getMembershipId())
				.orElseThrow(() -> new BookingException("Không tìm thấy gói tập."));
		if (!memberId.equals(membership.getMemberId())) {
			throw new BookingException("Gói tập không thuộc về hội viên này.");
		}
		if (!membership.isActive()) {
			throw new BookingException("Gói tập của bạn không còn hiệu lực vào ngày này.");
		}
		if (membership.getRemainingSessions() <= 0) {
			throw new BookingException("Bạn đã hết lượt PT trong gói. Vui lòng mua thêm gói.");
		}
		membership.setRemainingSessions(membership.getRemainingSessions() - 1);
		membershipRepository.save(membership);

		Booking booking = Booking.builder()
				.member(member)
				.membershipId(membership.getId())
				.note(note)
				.status(BookingStatus.PENDING)
				.build();
		booking.applySlot(slot);
		return bookingRepository.save(booking);
	}
}
