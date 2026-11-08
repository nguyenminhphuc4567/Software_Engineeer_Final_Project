package com.fitness.fitness_backend.dto.response;

import java.math.BigDecimal;
import java.time.LocalDate;

public record UserDto(long id, String email, String phone, String role, String status, String fullName, String avatar,
		LocalDate dob, BigDecimal heightCm, BigDecimal weightKg) {
}
