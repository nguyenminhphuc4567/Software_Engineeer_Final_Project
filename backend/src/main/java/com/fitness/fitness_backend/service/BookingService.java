package com.fitness.fitness_backend.service;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fitness.fitness_backend.dto.request.BatchBookingRequest;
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

	/** Giới hạn số khung giờ đặt trong một lần, tránh một request giữ khóa quá nhiều dòng pt_schedule cùng lúc. */
	private static final int MAX_SLOTS_PER_BATCH = 8;

	private final UserRepository userRepository;

	private final PtScheduleRepository ptScheduleRepository;

	private final MembershipRepository membershipRepository;

	private final BookingRepository bookingRepository;

	private final PtStatusRepository ptStatusRepository;

	private final AuditService auditService;

	/** Đặt một khung giờ (API cũ). Ủy quyền cho {@link #createBookings} để dùng chung một đường kiểm tra. */
	public Booking createBooking(BookingRequest request, Long memberId) {
		if (request == null) {
			throw new BookingException("Thiếu thông tin đặt lịch.");
		}
		BatchBookingRequest batch = new BatchBookingRequest();
		batch.setPtId(request.getPtId());
		batch.setMembershipId(request.getMembershipId());
		batch.setNote(request.getNote());
		batch.setScheduleIds(request.getScheduleId() == null ? null : List.of(request.getScheduleId()));
		return createBookings(batch, memberId).get(0);
	}

	/**
	 * Đặt nhiều khung giờ cùng lúc với cùng một PT, trừ nhiều buổi từ cùng một gói trong một transaction:
	 * một khung không hợp lệ (đã bị đặt, không đủ buổi, trùng giờ với lịch khác của chính hội viên...)
	 * thì toàn bộ rollback, không tạo nửa chừng.
	 */
	@Transactional(rollbackFor = Exception.class)
	public List<Booking> createBookings(BatchBookingRequest request, Long memberId) {
		if (request == null || memberId == null) {
			throw new BookingException("Thiếu thông tin đặt lịch.");
		}
		if (request.getPtId() == null || request.getMembershipId() == null) {
			throw new BookingException("Thiếu huấn luyện viên hoặc gói tập.");
		}
		if (request.getScheduleIds() == null || request.getScheduleIds().isEmpty()) {
			throw new BookingException("Vui lòng chọn ít nhất một khung giờ.");
		}
		// Loại trùng nhưng giữ thứ tự người dùng chọn, để thông báo lỗi (nếu có) theo đúng thứ tự đó.
		Set<Long> uniqueIds = new LinkedHashSet<>(request.getScheduleIds());
		if (uniqueIds.size() > MAX_SLOTS_PER_BATCH) {
			throw new BookingException("Chỉ được đặt tối đa " + MAX_SLOTS_PER_BATCH + " khung giờ trong một lần.");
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

		if (!ptStatusRepository.findActive(request.getPtId()).orElse(false)) {
			throw new BookingException("Huấn luyện viên này hiện không nhận lịch.");
		}

		// Sắp xếp tăng dần trước khi khóa: cùng thứ tự khóa giữa các transaction đồng thời, giảm nguy cơ deadlock.
		List<Long> sortedIds = new ArrayList<>(uniqueIds);
		sortedIds.sort(Long::compareTo);
		List<PtSchedule> slots = ptScheduleRepository.findAllByIdInAndPtIdForUpdate(sortedIds, request.getPtId());
		if (slots.size() != sortedIds.size()) {
			throw new BookingException("Một hoặc nhiều khung giờ không tồn tại hoặc không thuộc huấn luyện viên này.");
		}

		OffsetDateTime now = OffsetDateTime.now(PtSchedule.GYM_ZONE);
		for (PtSchedule slot : slots) {
			if (slot.isBlocked()) {
				throw new BookingException("Khung giờ " + slot.getStartTime() + " ngày " + slot.getWorkDate()
						+ " không còn khả dụng.");
			}
			if (slot.startAt().isBefore(now)) {
				throw new BookingException("Khung giờ " + slot.getStartTime() + " ngày " + slot.getWorkDate()
						+ " đã qua. Vui lòng chọn giờ khác.");
			}
		}

		List<Long> alreadyTaken = bookingRepository.findBookedScheduleIds(sortedIds);
		if (!alreadyTaken.isEmpty()) {
			throw new BookingException(
					"Một hoặc nhiều khung giờ vừa được người khác đặt. Vui lòng tải lại và chọn lại.");
		}

		// Hai khung tự chọn không được chồng giờ nhau (phòng trường hợp lịch PT có khung giờ dài hơn 30 phút).
		for (int i = 0; i < slots.size(); i++) {
			for (int j = i + 1; j < slots.size(); j++) {
				PtSchedule a = slots.get(i);
				PtSchedule b = slots.get(j);
				if (a.startAt().isBefore(b.endAt()) && b.startAt().isBefore(a.endAt())) {
					throw new BookingException("Các khung giờ đã chọn bị chồng lên nhau.");
				}
			}
		}
		for (PtSchedule slot : slots) {
			if (!bookingRepository.findActiveOverlappingByMember(memberId, slot.startAt(), slot.endAt(), null).isEmpty()) {
				throw new BookingException("Bạn đã có một lịch tập khác trùng khung giờ " + slot.getStartTime()
						+ " ngày " + slot.getWorkDate() + ".");
			}
		}

		Membership membership = membershipRepository.findByIdForUpdate(request.getMembershipId())
				.orElseThrow(() -> new BookingException("Không tìm thấy gói tập."));
		if (!memberId.equals(membership.getMemberId())) {
			throw new BookingException("Gói tập không thuộc về hội viên này.");
		}
		// Gói phải hợp lệ vào TỪNG ngày có khung giờ được chọn (có thể khác ngày nếu sau này cho chọn nhiều ngày).
		for (LocalDate workDate : slots.stream().map(PtSchedule::getWorkDate).collect(java.util.stream.Collectors.toCollection(LinkedHashSet::new))) {
			String ineligibleReason = membership.ineligibleReasonOn(workDate);
			if (ineligibleReason != null) {
				throw new BookingException(ineligibleReason);
			}
		}
		if (membership.getRemainingSessions() < slots.size()) {
			throw new BookingException("Gói tập chỉ còn " + membership.getRemainingSessions()
					+ " buổi, không đủ để đặt " + slots.size() + " khung giờ đã chọn.");
		}

		auditService.bindActorForTriggers();
		membership.setRemainingSessions(membership.getRemainingSessions() - slots.size());
		membershipRepository.save(membership);

		List<Booking> bookings = new ArrayList<>(slots.size());
		for (PtSchedule slot : slots) {
			Booking booking = Booking.builder()
					.member(member)
					.membershipId(membership.getId())
					.note(note)
					.status(BookingStatus.PENDING)
					.build();
			booking.applySlot(slot);
			bookings.add(booking);
		}
		return bookingRepository.saveAll(bookings);
	}
}
