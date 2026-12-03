package com.fitness.fitness_backend.controller;

import java.time.LocalDate;
import java.util.List;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.fitness.fitness_backend.dto.response.PtScheduleSlotDto;
import com.fitness.fitness_backend.dto.response.PageResponse;
import com.fitness.fitness_backend.security.CurrentUser;
import com.fitness.fitness_backend.service.PtScheduleService;
import com.fitness.fitness_backend.sqlsafe.PtSearchCriteria;
import com.fitness.fitness_backend.sqlsafe.PtSearchRepository;
import com.fitness.fitness_backend.sqlsafe.PtSort;
import com.fitness.fitness_backend.sqlsafe.PtSummary;

@RestController
@RequestMapping("/api/pts")
public class PtController {
	private final PtSearchRepository pts;
	private final PtScheduleService scheduleService;

	public PtController(PtSearchRepository pts, PtScheduleService scheduleService) {
		this.pts = pts;
		this.scheduleService = scheduleService;
	}

	@GetMapping
	public PageResponse<PtSummary> list(@RequestParam(required = false) String keyword,
			@RequestParam(required = false) String specialty,
			@RequestParam(required = false) java.math.BigDecimal minPrice,
			@RequestParam(required = false) java.math.BigDecimal maxPrice,
			@RequestParam(required = false) String sort,
			@RequestParam(defaultValue = "0") int page,
			@RequestParam(defaultValue = "20") int size) {
		CurrentUser.requireRole("MEMBER");
		return pts.searchPage(new PtSearchCriteria(keyword, specialty, minPrice, maxPrice, PtSort.parse(sort), false, page, size));
	}

	@GetMapping("/{ptId}/schedules")
	public List<PtScheduleSlotDto> slots(@PathVariable long ptId,
			@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
			@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
		CurrentUser.requireRole("MEMBER");
		return scheduleService.list(ptId, from, to);
	}
}
