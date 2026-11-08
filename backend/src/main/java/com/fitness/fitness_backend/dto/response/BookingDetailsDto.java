package com.fitness.fitness_backend.dto.response;

public record BookingDetailsDto(long id, String code, long memberId, String memberName, long ptId, String ptName,
		String ptAvatar, long scheduleId, long membershipId, String date, String start, String end, String note,
		String ptMessage, String rejectReason, String status, boolean refunded) {
}
