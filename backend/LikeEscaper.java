package com.fitness.fitness_backend.sqlsafe;

/**
 * Thoát ký tự đặc biệt của LIKE/ILIKE (\ % _) trong dữ liệu người dùng.
 * Tham số hóa chặn SQL injection, nhưng KHÔNG chặn người dùng gõ "%" để quét toàn bảng;
 * dùng cùng mệnh đề ESCAPE '\'.
 */
public final class LikeEscaper {

	private LikeEscaper() {
	}

	/** Trả về mẫu "%giá_trị%" đã thoát, dùng với: ILIKE :pattern ESCAPE '\' */
	public static String contains(String raw) {
		return "%" + escape(raw) + "%";
	}

	public static String escape(String raw) {
		return raw.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
	}
}
