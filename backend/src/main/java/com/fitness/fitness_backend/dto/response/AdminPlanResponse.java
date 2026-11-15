package com.fitness.fitness_backend.dto.response;

import java.math.BigDecimal;
import java.util.List;

public record AdminPlanResponse(
		Long id,
		String name,
		BigDecimal price,
		Integer durationDays,
		Integer ptSessions,
		List<String> benefits,
		String terms,
		Boolean featured,
		Boolean isActive,
		String status
) {}
