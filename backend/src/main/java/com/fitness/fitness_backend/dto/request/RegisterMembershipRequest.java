package com.fitness.fitness_backend.dto.request;

/**
 * Yêu cầu đăng ký/gia hạn gói tập (UC-05).
 * simulateFailure: cờ tùy chọn dùng demo UC-05 AF-3 (thanh toán giả lập thất bại, chỉ dùng trong test nội bộ).
 * password: mật khẩu hội viên để xác nhận thanh toán; chỉ dùng để so khớp hash, không lưu và không ghi log.
 */
public record RegisterMembershipRequest(Long planId, String paymentMethod, String mode, Boolean simulateFailure,
		String password) {

	public RegisterMembershipRequest(Long planId, String paymentMethod, String mode, Boolean simulateFailure) {
		this(planId, paymentMethod, mode, simulateFailure, null);
	}

	public RegisterMembershipRequest(Long planId, String paymentMethod, String mode) {
		this(planId, paymentMethod, mode, false, null);
	}

	/** Không đưa mật khẩu vào chuỗi log. */
	@Override
	public String toString() {
		return "RegisterMembershipRequest[planId=" + planId + ", paymentMethod=" + paymentMethod + ", mode=" + mode
				+ ", simulateFailure=" + simulateFailure + ", password=***]";
	}
}
