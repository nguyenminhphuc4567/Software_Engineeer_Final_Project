package com.fitness.fitness_backend.sqlsafe;

/**
 * WHITELIST cột sắp xếp. Tên cột KHÔNG BAO GIỜ nhận từ người dùng, vì ORDER BY không thể tham số hóa;
 * client chỉ chọn một hằng enum, SQL lấy chuỗi cố định bên dưới. Giá trị lạ -> IllegalArgumentException.
 */
public enum PtSort {
	PRICE("p.price"),
	RATING("p.rating"),
	EXPERIENCE("p.experience_years"),
	NAME("p.full_name");

	private final String column;

	PtSort(String column) {
		this.column = column;
	}

	String column() {
		return column;
	}

	/** Parse an toàn từ query-string: ?sort=price. Ném lỗi nếu không thuộc whitelist. */
	public static PtSort parse(String raw) {
		if (raw == null || raw.isBlank()) {
			return RATING;
		}
		return PtSort.valueOf(raw.trim().toUpperCase(java.util.Locale.ROOT));
	}
}
