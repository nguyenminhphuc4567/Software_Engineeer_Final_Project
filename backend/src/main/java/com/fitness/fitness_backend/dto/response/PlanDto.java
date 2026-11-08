package com.fitness.fitness_backend.dto.response;

import java.math.BigDecimal;
import java.util.List;

public record PlanDto(long id, String name, BigDecimal price, int durationDays, int ptSessions, List<String> benefits,
		String terms, boolean featured) {
}
