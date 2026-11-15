package com.fitness.fitness_backend.service;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.fitness.fitness_backend.dto.request.PtScheduleUpdateRequest;
import com.fitness.fitness_backend.dto.response.PtScheduleSlotDto;
import com.fitness.fitness_backend.entity.BookingStatus;
import com.fitness.fitness_backend.entity.PtSchedule;
import com.fitness.fitness_backend.entity.User;
import com.fitness.fitness_backend.repository.BookingRepository;
import com.fitness.fitness_backend.repository.PtScheduleRepository;
import com.fitness.fitness_backend.repository.UserRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class PtScheduleService {
	private static final List<BookingStatus> ACTIVE = List.of(BookingStatus.PENDING, BookingStatus.CONFIRMED);
	private final PtScheduleRepository schedules;
	private final BookingRepository bookings;
	private final UserRepository users;

	@Transactional
	public List<PtScheduleSlotDto> list(long ptId, LocalDate from, LocalDate to) {
		validateRange(from, to);
		ensureSlotsExist(ptId, from, to);
		var rows = schedules.findByPt_IdAndWorkDateBetweenOrderByWorkDateAscStartTimeAsc(ptId, from, to);
		Set<Long> booked = Set.copyOf(bookings.findActiveScheduleIds(ptId, from, to, ACTIVE));
		OffsetDateTime now = OffsetDateTime.now(PtSchedule.GYM_ZONE);
		return rows.stream().map(slot -> {
			String status = slot.isBlocked() ? "BLOCKED" : booked.contains(slot.getId()) ? "BOOKED"
					: slot.startAt().isBefore(now) ? "PAST" : "AVAILABLE";
			return new PtScheduleSlotDto(slot.getId(), ptId, slot.getWorkDate(), format(slot.getStartTime()),
					format(slot.getEndTime()), status);
		}).toList();
	}

	@Transactional
	public void ensureSlotsExist(long ptId, LocalDate from, LocalDate to) {
		validateRange(from, to);
		User ptUser = users.findById(ptId)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy huấn luyện viên."));

		var existing = schedules.findByPt_IdAndWorkDateBetweenOrderByWorkDateAscStartTimeAsc(ptId, from, to);
		Set<String> existingKeys = existing.stream()
				.map(s -> s.getWorkDate() + "_" + format(s.getStartTime()))
				.collect(Collectors.toSet());

		List<PtSchedule> newSlots = new ArrayList<>();
		for (LocalDate d = from; !d.isAfter(to); d = d.plusDays(1)) {
			boolean isSunday = d.getDayOfWeek() == DayOfWeek.SUNDAY;
			for (int h = 8; h < 18; h++) {
				for (int m : new int[] { 0, 30 }) {
					LocalTime start = LocalTime.of(h, m);
					String key = d + "_" + format(start);
					if (existingKeys.contains(key)) {
						continue;
					}
					LocalTime end = start.plusMinutes(30);
					boolean isLunch = (h >= 12 && h < 14);
					boolean blocked = isSunday || isLunch;

					newSlots.add(PtSchedule.builder()
							.pt(ptUser)
							.workDate(d)
							.startTime(start)
							.endTime(end)
							.blocked(blocked)
							.build());
				}
			}
		}

		if (!newSlots.isEmpty()) {
			schedules.saveAll(newSlots);
		}
	}

	@Transactional
	public void update(long ptId, PtScheduleUpdateRequest request) {
		if (request == null || request.slots() == null || request.slots().size() > 200) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Danh sách khung giờ không hợp lệ.");
		}
		OffsetDateTime now = OffsetDateTime.now(PtSchedule.GYM_ZONE);
		for (PtScheduleUpdateRequest.SlotUpdate change : request.slots()) {
			PtSchedule slot = schedules.findByIdAndPtIdForUpdate(change.id(), ptId)
					.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy khung giờ của bạn."));
			if (!slot.startAt().isAfter(now)) {
				throw new ResponseStatusException(HttpStatus.CONFLICT, "Không thể thay đổi khung giờ đã qua.");
			}
			boolean booked = bookings.existsBySchedule_IdAndStatusIn(slot.getId(), ACTIVE);
			if (booked && !change.available()) {
				throw new ResponseStatusException(HttpStatus.CONFLICT, "Khung giờ đã có hội viên đặt, không thể khóa.");
			}
			if (!booked) slot.setAvailable(change.available());
		}
	}

	private static void validateRange(LocalDate from, LocalDate to) {
		if (from == null || to == null || to.isBefore(from) || to.isAfter(from.plusDays(31))) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Khoảng ngày tìm lịch không hợp lệ.");
		}
	}

	private static String format(java.time.LocalTime t) {
		return String.format("%02d:%02d", t.getHour(), t.getMinute());
	}
}
