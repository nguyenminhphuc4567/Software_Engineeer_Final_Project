package com.fitness.fitness_backend.dto.response;

import com.fitness.fitness_backend.entity.BookingStatus;

public record CancelBookingResponse(
		Long bookingId,
		String code,
		BookingStatus status,
		int refundedSessions,
		int remainingSessions) {
}
