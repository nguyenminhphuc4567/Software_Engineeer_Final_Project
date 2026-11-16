package com.fitness.fitness_backend.controller;

import java.util.List;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.fitness.fitness_backend.dto.request.AdminPlanRequest;
import com.fitness.fitness_backend.dto.response.AdminPlanResponse;
import com.fitness.fitness_backend.service.AdminPlanService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/admin/plans")
@PreAuthorize("hasRole('ADMIN') or hasAuthority('PERM_PLANS')")
@RequiredArgsConstructor
public class AdminPlanController {

	private final AdminPlanService planService;

	@GetMapping
	public ResponseEntity<List<AdminPlanResponse>> list() {
		return ResponseEntity.ok(planService.getAllPlans());
	}

	@PostMapping
	public ResponseEntity<AdminPlanResponse> create(@Valid @RequestBody AdminPlanRequest request) {
		return ResponseEntity.ok(planService.createPlan(request));
	}

	@PutMapping("/{id}")
	public ResponseEntity<AdminPlanResponse> update(@PathVariable Long id, @Valid @RequestBody AdminPlanRequest request) {
		return ResponseEntity.ok(planService.updatePlan(id, request));
	}

	@PutMapping("/{id}/status")
	public ResponseEntity<AdminPlanResponse> updateStatus(@PathVariable Long id, @RequestBody Map<String, Boolean> body) {
		boolean active = body.getOrDefault("isActive", true);
		return ResponseEntity.ok(planService.updateStatus(id, active));
	}
}
