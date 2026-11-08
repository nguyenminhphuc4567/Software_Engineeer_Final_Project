package com.fitness.fitness_backend.controller;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.fitness.fitness_backend.dto.response.PtScheduleSlotDto;
import com.fitness.fitness_backend.repository.BookingRepository;
import com.fitness.fitness_backend.repository.PtScheduleRepository;
import com.fitness.fitness_backend.security.CurrentUser;
import com.fitness.fitness_backend.sqlsafe.PtSummary;
import com.fitness.fitness_backend.sqlsafe.PtSearchCriteria;
import com.fitness.fitness_backend.sqlsafe.PtSearchRepository;
import com.fitness.fitness_backend.sqlsafe.PtSort;

@RestController
@RequestMapping("/api/pts")
public class PtController {
	private static final List<com.fitness.fitness_backend.entity.BookingStatus> ACTIVE =
			List.of(com.fitness.fitness_backend.entity.BookingStatus.PENDING,
					com.fitness.fitness_backend.entity.BookingStatus.CONFIRMED);

	private final PtSearchRepository pts;
	private final PtScheduleRepository schedules;
	private final BookingRepository bookings;

	public PtController(PtSearchRepository pts, PtScheduleRepository schedules, BookingRepository bookings) {
		this.pts = pts;
		this.schedules = schedules;
		this.bookings = bookings;
	}

	@GetMapping
	public List<PtSummary> list(@RequestParam(required = false) String keyword,
			@RequestParam(required = false) String specialty,
			@RequestParam(required = false) java.math.BigDecimal maxPrice,
			@RequestParam(required = false) String sort,
			@RequestParam(defaultValue = "0") int page,
			@RequestParam(defaultValue = "50") int size) {
		CurrentUser.requireRole("MEMBER");
		return pts.search(new PtSearchCriteria(keyword, specialty, maxPrice, PtSort.parse(sort), false, page, size));
	}

	@GetMapping("/{ptId}/schedules")
	public List<PtScheduleSlotDto> slots(@PathVariable long ptId,
			@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
			@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
		CurrentUser.requireRole("MEMBER");
		if (to.isBefore(from) || to.isAfter(from.plusDays(31))) {
			throw com.fitness.fitness_backend.exception.ApiException.badRequest("Khoảng ngày tìm lịch không hợp lệ.", java.util.Map.of());
		}
		var rows = schedules.findByPt_IdAndWorkDateBetweenOrderByWorkDateAscStartTimeAsc(ptId, from, to);
		var booked = java.util.Set.copyOf(bookings.findActiveScheduleIds(ptId, from, to, ACTIVE));
		var now = java.time.OffsetDateTime.now(com.fitness.fitness_backend.entity.PtSchedule.GYM_ZONE);
		return rows.stream().map(slot -> {
			String status = slot.isBlocked() ? "BLOCKED" : booked.contains(slot.getId()) ? "BOOKED"
					: slot.startAt().isBefore(now) ? "PAST" : "AVAILABLE";
			return new PtScheduleSlotDto(slot.getId(), slot.getPt().getId(), slot.getWorkDate(),
					format(slot.getStartTime()), format(slot.getEndTime()), status);
		}).toList();
	}

	private static String format(LocalTime t) { return String.format("%02d:%02d", t.getHour(), t.getMinute()); }
}
