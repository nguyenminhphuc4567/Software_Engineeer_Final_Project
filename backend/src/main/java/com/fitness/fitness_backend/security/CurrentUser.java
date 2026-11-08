package com.fitness.fitness_backend.security;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

import com.fitness.fitness_backend.exception.ApiException;

/** Lấy danh tính từ SecurityContext (đã được TokenAuthFilter xác thực). Tuyệt đối không tin id trong body/query. */
public final class CurrentUser {

	private CurrentUser() {
	}

	public static AuthPrincipal require() {
		Authentication auth = SecurityContextHolder.getContext().getAuthentication();
		if (auth != null && auth.getPrincipal() instanceof AuthPrincipal p) {
			return p;
		}
		throw ApiException.unauthorized("Phiên đăng nhập không hợp lệ hoặc đã hết hạn.");
	}

	public static AuthPrincipal requireRole(String role) {
		AuthPrincipal p = require();
		if (!role.equals(p.role())) {
			throw ApiException.forbidden("Bạn không có quyền thực hiện thao tác này.");
		}
		return p;
	}
}
