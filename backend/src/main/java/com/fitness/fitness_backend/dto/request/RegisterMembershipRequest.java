package com.fitness.fitness_backend.dto.request;

/**
 * Yêu cầu đăng ký/gia hạn gói tập (UC-05).
 * simulateFailure: cờ tùy chọn dùng demo UC-05 AF-3 (thanh toán giả lập thất bại).
 */
public record RegisterMembershipRequest(Long planId, String paymentMethod, String mode, Boolean simulateFailure) {
	public RegisterMembershipRequest(Long planId, String paymentMethod, String mode) {
		this(planId, paymentMethod, mode, false);
	}
}
