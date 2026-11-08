package com.fitness.fitness_backend.controller;

import java.time.LocalDate;
import java.util.List;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.fitness.fitness_backend.dto.request.PtScheduleUpdateRequest;
import com.fitness.fitness_backend.dto.response.PtScheduleSlotDto;
import com.fitness.fitness_backend.security.CurrentUser;
import com.fitness.fitness_backend.service.PtScheduleService;

@RestController
@RequestMapping("/api/pt/schedules")
public class PtScheduleController {
	private final PtScheduleService schedules;

	public PtScheduleController(PtScheduleService schedules) { this.schedules = schedules; }

	@GetMapping
	public List<PtScheduleSlotDto> list(@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
			@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
		return schedules.list(CurrentUser.requireRole("PT").accountId(), from, to);
	}

	@PutMapping
	public List<PtScheduleSlotDto> update(@RequestBody PtScheduleUpdateRequest request,
			@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
			@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
		long ptId = CurrentUser.requireRole("PT").accountId();
		schedules.update(ptId, request);
		return schedules.list(ptId, from, to);
	}
}
