package com.fitness.fitness_backend.dto.response;

import java.math.BigDecimal;
import java.util.List;

public record CreatePtResponse(
		Long accountId,
		String name,
		String email,
		String phone,
		String role,
		String status,
		List<String> specialties,
		BigDecimal price,
		BigDecimal baseSalary,
		BigDecimal showRate
) {}
