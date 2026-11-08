package com.fitness.fitness_backend.dto.request;

/**
 * planId: gói muốn đăng ký.
 * mode: EXTEND (cộng dồn vào gói đang ACTIVE) hoặc REPLACE (thay gói, bắt đầu từ hôm nay). Mặc định REPLACE.
 * paymentMethod: CASH, TRANSFER hoặc SIMULATED.
 */
public record RegisterMembershipRequest(Long planId, String mode, String paymentMethod) {
}
