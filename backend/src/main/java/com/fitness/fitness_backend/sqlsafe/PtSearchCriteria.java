package com.fitness.fitness_backend.sqlsafe;

import java.math.BigDecimal;

/** Tiêu chí tìm PT (UC-09). Mọi trường đều tùy chọn (null = không lọc). */
public record PtSearchCriteria(String keyword, String specialty, BigDecimal minPrice, BigDecimal maxPrice,
		PtSort sort, boolean ascending, int page, int size) {

	public static final int DEFAULT_PAGE_SIZE = 20; // NFR-07
	public static final int MAX_PAGE_SIZE = 20;

	public PtSearchCriteria {
		keyword = blankToNull(keyword);
		specialty = blankToNull(specialty);
		sort = sort == null ? PtSort.RATING : sort;
		page = Math.max(page, 0);
		size = size <= 0 ? DEFAULT_PAGE_SIZE : Math.min(size, MAX_PAGE_SIZE);
	}

	public PtSearchCriteria(String keyword, String specialty, BigDecimal maxPrice, PtSort sort,
			boolean ascending, int page, int size) {
		this(keyword, specialty, null, maxPrice, sort, ascending, page, size);
	}

	private static String blankToNull(String s) {
		return s == null || s.isBlank() ? null : s.trim();
	}
}
