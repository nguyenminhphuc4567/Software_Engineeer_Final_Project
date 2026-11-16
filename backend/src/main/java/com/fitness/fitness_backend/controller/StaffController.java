package com.fitness.fitness_backend.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.fitness.fitness_backend.dto.request.CancelBookingRequest;
import com.fitness.fitness_backend.dto.response.CancelBookingResponse;
import com.fitness.fitness_backend.service.StaffBookingService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/staff")
@PreAuthorize("hasAnyRole('ADMIN', 'STAFF')")
@RequiredArgsConstructor
public class StaffController {

	private final StaffBookingService staffBookingService;

	@PreAuthorize("hasRole('ADMIN') or hasAuthority('PERM_BOOKINGS')")
	@PutMapping("/bookings/{bookingId}/cancel")
	public ResponseEntity<CancelBookingResponse> cancelBooking(
			@PathVariable Long bookingId,
			@Valid @RequestBody CancelBookingRequest request) {
		return ResponseEntity.ok(staffBookingService.cancelBooking(bookingId, request.reason()));
	}
}
