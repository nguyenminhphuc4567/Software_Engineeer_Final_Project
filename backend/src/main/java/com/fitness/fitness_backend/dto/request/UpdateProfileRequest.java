package com.fitness.fitness_backend.dto.request;

import java.math.BigDecimal;
import java.time.LocalDate;

public record UpdateProfileRequest(String fullName, String avatar, LocalDate dob, BigDecimal heightCm, BigDecimal weightKg) {
}
