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

import com.fitness.fitness_backend.dto.request.CreateMemberRequest;
import com.fitness.fitness_backend.dto.response.StaffMemberResponse;
import com.fitness.fitness_backend.dto.response.StaffPtResponse;
import com.fitness.fitness_backend.service.StaffOperationService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/staff")
@PreAuthorize("hasAnyRole('ADMIN', 'STAFF')")
@RequiredArgsConstructor
public class StaffOperationController {

	private final StaffOperationService staffService;

	@PreAuthorize("hasRole('ADMIN') or hasAuthority('PERM_PTS')")
	@GetMapping("/pts")
	public ResponseEntity<List<StaffPtResponse>> getPts() {
		return ResponseEntity.ok(staffService.getPts());
	}

	@PreAuthorize("hasRole('ADMIN') or hasAuthority('PERM_PTS')")
	@PutMapping("/pts/{id}/status")
	public ResponseEntity<Map<String, String>> updatePtStatus(@PathVariable Long id, @RequestBody Map<String, String> body) {
		String status = body.getOrDefault("status", "ACTIVE");
		staffService.updatePtStatus(id, status);
		return ResponseEntity.ok(Map.of("message", "Cập nhật trạng thái PT thành công", "status", status));
	}

	@PreAuthorize("hasRole('ADMIN') or hasAuthority('PERM_MEMBERS')")
	@GetMapping("/members")
	public ResponseEntity<List<StaffMemberResponse>> getMembers() {
		return ResponseEntity.ok(staffService.getMembers());
	}

	@PreAuthorize("hasRole('ADMIN') or hasAuthority('PERM_MEMBERS')")
	@PostMapping("/members")
	public ResponseEntity<StaffMemberResponse> createMember(@Valid @RequestBody CreateMemberRequest request) {
		return ResponseEntity.ok(staffService.createMember(request));
	}

	@PreAuthorize("hasRole('ADMIN') or hasAuthority('PERM_MEMBERS')")
	@PutMapping("/members/{id}/status")
	public ResponseEntity<Map<String, String>> updateMemberStatus(@PathVariable Long id, @RequestBody Map<String, String> body) {
		String status = body.getOrDefault("status", "ACTIVE");
		staffService.updateMemberStatus(id, status);
		return ResponseEntity.ok(Map.of("message", "Cập nhật trạng thái hội viên thành công", "status", status));
	}

	@PreAuthorize("hasRole('ADMIN') or hasAuthority('PERM_MEMBERS')")
	@PutMapping("/members/{id}")
	public ResponseEntity<StaffMemberResponse> updateMember(@PathVariable Long id, @RequestBody Map<String, String> body) {
		String fullName = body.get("name");
		String phone = body.get("phone");
		return ResponseEntity.ok(staffService.updateMember(id, fullName, phone));
	}

}
