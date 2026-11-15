package com.fitness.fitness_backend.dto.response;

public record StaffMemberResponse(
		Long id,
		String name,
		String email,
		String phone,
		String status,
		String joinedAt
) {}
