package com.fitness.fitness_backend.dto.request;

import java.math.BigDecimal;
import java.util.List;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record AdminPlanRequest(
		@NotBlank(message = "Tên gói không được để trống") String name,
		@NotNull(message = "Giá gói không được để trống") @Positive(message = "Giá gói phải lớn hơn 0") BigDecimal price,
		@NotNull(message = "Thời hạn không được để trống") Integer durationDays,
		Integer ptSessions,
		List<String> benefits,
		String terms,
		Boolean featured,
		Boolean isActive
) {}
