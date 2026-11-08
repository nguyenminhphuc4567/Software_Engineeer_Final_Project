package com.fitness.fitness_backend.dto.response;

import java.time.LocalDate;

/**
 * status đã tính theo ngày hiện tại: ACTIVE | EXPIRED | CANCELLED.
 * bookable = đủ điều kiện đặt lịch PT (ACTIVE, trong hạn, còn lượt). reason giải thích khi bookable = false.
 */
public record MembershipDto(long id, long planId, String planName, String status, LocalDate startDate, LocalDate endDate,
		int totalSessions, int remainingSessions, long daysRemaining, boolean bookable, String reason) {
}
