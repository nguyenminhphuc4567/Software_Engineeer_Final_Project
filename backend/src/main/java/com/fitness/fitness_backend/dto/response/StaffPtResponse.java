package com.fitness.fitness_backend.dto.response;

import java.math.BigDecimal;
import java.util.List;

public record StaffPtResponse(
		Long id,
		String name,
		String email,
		String phone,
		String avatar,
		String bio,
		List<String> specialties,
		String gender,
		BigDecimal price,
		BigDecimal rating,
		Integer reviewsCount,
		Integer experienceYears,
		String status
) {}
