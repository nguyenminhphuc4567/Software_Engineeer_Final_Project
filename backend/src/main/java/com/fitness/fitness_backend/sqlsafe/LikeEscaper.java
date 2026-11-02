package com.fitness.fitness_backend.sqlsafe;

/**
 * Thoát ký tự đặc biệt của LIKE/ILIKE (% _ \) để từ khóa người dùng nhập luôn được hiểu là chữ thường,
 * không phải ký tự đại diện. Dùng cùng mệnh đề: ilike :pattern escape '\'.
 */
public final class LikeEscaper {

	private LikeEscaper() {
	}

	/** "50%_off\" -> "%50\%\_off\\%" (khớp nếu chuỗi CHỨA từ khóa). */
	public static String contains(String raw) {
		return "%" + escape(raw) + "%";
	}

	static String escape(String raw) {
		if (raw == null) {
			return "";
		}
		StringBuilder sb = new StringBuilder(raw.length() + 8);
		for (int i = 0; i < raw.length(); i++) {
			char c = raw.charAt(i);
			if (c == '\\' || c == '%' || c == '_') {
				sb.append('\\');
			}
			sb.append(c);
		}
		return sb.toString();
	}
}
