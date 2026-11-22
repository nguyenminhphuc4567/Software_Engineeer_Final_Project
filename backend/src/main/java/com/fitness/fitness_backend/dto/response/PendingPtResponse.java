package com.fitness.fitness_backend.dto.response;

import java.time.OffsetDateTime;
import java.util.List;

public record PendingPtResponse(
		Long accountId,
		String fullName,
		String email,
		String phone,
		List<String> specialties,
		String bio,
		String gender,
		Integer experienceYears,
		OffsetDateTime submittedAt
) {}
