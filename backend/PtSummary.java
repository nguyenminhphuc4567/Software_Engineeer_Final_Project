package com.fitness.fitness_backend.sqlsafe;

import java.math.BigDecimal;
import java.util.List;

/** DTO trả về cho danh sách PT: không lộ cấu trúc bảng (13.5.2). */
public record PtSummary(long id, String fullName, String avatar, String bio, List<String> specialties,
		String gender, BigDecimal price, BigDecimal rating, int reviewsCount, int experienceYears) {
}
