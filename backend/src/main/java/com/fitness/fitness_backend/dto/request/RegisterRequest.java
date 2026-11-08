package com.fitness.fitness_backend.dto.request;

/** Đăng ký hội viên. Mọi giá trị được kiểm tra lại ở server (xem Validators). */
public record RegisterRequest(String fullName, String phone, String email, String password) {
}
