package com.fitness.fitness_backend.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.fitness.fitness_backend.dto.response.BookingDetailsDto;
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
	@GetMapping("/bookings")
	public ResponseEntity<List<BookingDetailsDto>> listBookings() {
		return ResponseEntity.ok(staffBookingService.getAllBookings());
	}

	@PreAuthorize("hasRole('ADMIN') or hasAuthority('PERM_BOOKINGS')")
	@PutMapping("/bookings/{bookingId}/cancel")
	public ResponseEntity<CancelBookingResponse> cancelBooking(
			@PathVariable Long bookingId,
			@Valid @RequestBody CancelBookingRequest request) {
		return ResponseEntity.ok(staffBookingService.cancelBooking(bookingId, request.reason()));
	}

	private final com.fitness.fitness_backend.repository.jdbc.AccountJdbcRepository accounts;

	@GetMapping("/permissions")
	public ResponseEntity<List<String>> getStaffPermissions() {
		com.fitness.fitness_backend.security.AuthPrincipal who = com.fitness.fitness_backend.security.CurrentUser.require();
		if ("ADMIN".equalsIgnoreCase(who.role())) {
			return ResponseEntity.ok(List.of("members", "pts", "plans", "bookings", "reports", "payroll"));
		}
		return ResponseEntity.ok(accounts.findPermissionsByAccountId(who.accountId()));
	}

}
