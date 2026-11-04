package com.fitness.fitness_backend.dto.response;

public record AuthUserResponse(Long id, String email, String phone, String role) {
}