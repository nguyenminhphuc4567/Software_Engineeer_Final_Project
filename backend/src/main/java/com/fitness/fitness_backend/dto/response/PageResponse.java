package com.fitness.fitness_backend.dto.response;

import java.util.List;

/** Metadata phân trang dùng chung cho API danh sách. */
public record PageResponse<T>(List<T> items, long totalItems, int page, int size, int totalPages) {
	public static <T> PageResponse<T> of(List<T> items, long total, int page, int size) {
		return new PageResponse<>(items, total, page, size, (int) ((total + size - 1) / size));
	}
}
