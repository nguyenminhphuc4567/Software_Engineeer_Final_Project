package com.fitness.fitness_backend.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.fitness.fitness_backend.dto.request.CreatePtRequest;
import com.fitness.fitness_backend.dto.request.UpdatePtStatusRequest;
import com.fitness.fitness_backend.dto.request.ReviewPtRequest;
import com.fitness.fitness_backend.dto.response.CreatePtResponse;
import com.fitness.fitness_backend.dto.response.PendingPtResponse;
import com.fitness.fitness_backend.dto.response.PtReviewResponse;
import com.fitness.fitness_backend.dto.response.PtStatusResponse;
import com.fitness.fitness_backend.service.AdminPtService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
@RequiredArgsConstructor
public class AdminController {

	private final AdminPtService adminPtService;

	@PostMapping("/pts")
	public ResponseEntity<CreatePtResponse> createPt(@Valid @RequestBody CreatePtRequest request) {
		return ResponseEntity.status(HttpStatus.CREATED).body(adminPtService.createPt(request));
	}

	@GetMapping("/pts/pending")
	public ResponseEntity<java.util.List<PendingPtResponse>> pendingPtRegistrations() {
		return ResponseEntity.ok(adminPtService.pendingRegistrations());
	}

	@PutMapping("/pts/{id}/review")
	public ResponseEntity<PtReviewResponse> reviewPtRegistration(
			@PathVariable Long id, @Valid @RequestBody ReviewPtRequest request) {
		return ResponseEntity.ok(adminPtService.reviewRegistration(id, request.approved()));
	}

	@PutMapping("/pts/{id}/status")
	public ResponseEntity<PtStatusResponse> updatePtStatus(
			@PathVariable Long id,
			@Valid @RequestBody UpdatePtStatusRequest request) {
		return ResponseEntity.ok(adminPtService.updateStatus(id, request.active()));
	}
}
