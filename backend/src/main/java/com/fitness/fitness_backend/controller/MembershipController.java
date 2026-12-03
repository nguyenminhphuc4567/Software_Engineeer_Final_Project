package com.fitness.fitness_backend.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.fitness.fitness_backend.dto.request.RegisterMembershipRequest;
import com.fitness.fitness_backend.dto.response.MembershipDto;
import com.fitness.fitness_backend.dto.response.PurchaseDto;
import com.fitness.fitness_backend.dto.response.RegisterMembershipResponse;
import com.fitness.fitness_backend.security.CurrentUser;
import com.fitness.fitness_backend.service.MembershipService;

/** Chỉ role MEMBER (cấu hình ở SecurityConfig). Hội viên luôn là người trong token, không nhận memberId từ client. */
@RestController
@RequestMapping("/api/memberships")
public class MembershipController {

	private final MembershipService memberships;

	public MembershipController(MembershipService memberships) {
		this.memberships = memberships;
	}

	/** FR-08/09: 200 + gói hiện tại (hoặc gần nhất), 204 nếu chưa từng đăng ký. */
	@GetMapping("/current")
	public ResponseEntity<MembershipDto> current() {
		return memberships.current(CurrentUser.requireRole("MEMBER").accountId()).map(ResponseEntity::ok)
				.orElseGet(() -> ResponseEntity.noContent().build());
	}

	/** UC-05: hội viên xác nhận bằng mật khẩu của chính mình; chỉ nhận tiền mặt tại quầy. */
	@PostMapping
	public ResponseEntity<RegisterMembershipResponse> register(@RequestBody RegisterMembershipRequest request) {
		return ResponseEntity.status(HttpStatus.CREATED)
				.body(memberships.registerByMember(CurrentUser.requireRole("MEMBER").accountId(), request));
	}

	@GetMapping("/purchases")
	public List<PurchaseDto> purchases() {
		return memberships.purchases(CurrentUser.requireRole("MEMBER").accountId());
	}
}
