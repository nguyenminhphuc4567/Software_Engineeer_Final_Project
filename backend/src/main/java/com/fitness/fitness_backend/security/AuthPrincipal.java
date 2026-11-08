package com.fitness.fitness_backend.security;

import java.security.Principal;

/**
 * Danh tính của người đang gọi API, lấy từ token đã xác thực (không bao giờ lấy từ body/query).
 * Implement {@link Principal} với getName() = email để AuditService.currentActorId() (tra id theo auth.getName())
 * ghi đúng người thao tác vào audit log.
 */
public record AuthPrincipal(long accountId, String role, String email) implements Principal {

	@Override
	public String getName() {
		return email;
	}
}
