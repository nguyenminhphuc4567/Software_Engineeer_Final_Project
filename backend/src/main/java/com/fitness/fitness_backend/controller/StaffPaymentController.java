package com.fitness.fitness_backend.controller;

import java.util.List;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.fitness.fitness_backend.dto.request.ConfirmStaffPaymentRequest;
import com.fitness.fitness_backend.dto.response.StaffPaymentDto;
import com.fitness.fitness_backend.service.StaffPaymentService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/staff/payments")
@PreAuthorize("hasAnyRole('ADMIN', 'STAFF')")
@RequiredArgsConstructor
public class StaffPaymentController {

	private final StaffPaymentService staffPaymentService;

	@PreAuthorize("hasRole('ADMIN') or hasAuthority('PERM_PLANS')")
	@GetMapping
	public ResponseEntity<List<StaffPaymentDto>> listPayments(@RequestParam(required = false) String status) {
		return ResponseEntity.ok(staffPaymentService.listPayments(status));
	}

	@PreAuthorize("hasRole('ADMIN') or hasAuthority('PERM_PLANS')")
	@PutMapping("/{id}/confirm")
	public ResponseEntity<StaffPaymentDto> confirmPayment(
			@PathVariable Long id,
			@RequestBody(required = false) ConfirmStaffPaymentRequest request) {
		String password = request != null ? request.password() : null;
		return ResponseEntity.ok(staffPaymentService.confirmPaymentWithPassword(id, password));
	}

	@PreAuthorize("hasRole('ADMIN') or hasAuthority('PERM_PLANS')")
	@PutMapping("/{id}/refund")
	public ResponseEntity<StaffPaymentDto> refundPayment(
			@PathVariable Long id,
			@RequestBody(required = false) Map<String, String> body) {
		String reason = body != null && body.get("reason") != null ? body.get("reason").trim() : "Khách yêu cầu hoàn tiền tại quầy";
		return ResponseEntity.ok(staffPaymentService.refundPayment(id, reason));
	}
}
