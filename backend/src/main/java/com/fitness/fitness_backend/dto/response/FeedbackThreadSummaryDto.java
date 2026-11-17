package com.fitness.fitness_backend.dto.response;

import java.time.OffsetDateTime;

public record FeedbackThreadSummaryDto(
		Long accountId,
		String name,
		String email,
		String phone,
		String role,
		String lastMessage,
		OffsetDateTime lastMessageAt,
		int messageCount
) {}
