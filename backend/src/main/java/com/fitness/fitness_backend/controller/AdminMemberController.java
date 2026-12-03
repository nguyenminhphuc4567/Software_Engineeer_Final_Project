package com.fitness.fitness_backend.controller;

import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.fitness.fitness_backend.security.CurrentUser;
import com.fitness.fitness_backend.service.AdminMemberService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/admin/members")
@PreAuthorize("hasRole('ADMIN')")
@RequiredArgsConstructor
public class AdminMemberController {

	private final AdminMemberService adminMemberService;

	@DeleteMapping("/{id}")
	public ResponseEntity<Map<String, Object>> deleteMember(@PathVariable Long id) {
		Long adminId = CurrentUser.require().accountId();
		return ResponseEntity.ok(adminMemberService.deleteMember(id, adminId));
	}
}
