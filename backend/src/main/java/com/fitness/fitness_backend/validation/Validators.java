package com.fitness.fitness_backend.validation;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.regex.Pattern;

/**
 * Kiểm tra dữ liệu ở server (không tin frontend). Mỗi hàm trả về thông báo lỗi tiếng Việt, hoặc null nếu hợp lệ.
 * Quy tắc khớp SRS FR-01 và ràng buộc CSDL (V1__init_schema.sql).
 */
public final class Validators {

	public static final int EMAIL_MAX = 255;

	public static final int NAME_MIN = 2;

	public static final int NAME_MAX = 120;

	public static final int PASSWORD_MIN = 8;

	/** bcrypt chỉ dùng 72 byte đầu: chặn mật khẩu dài hơn để không bị cắt âm thầm. */
	public static final int PASSWORD_MAX_BYTES = 72;

	private static final Pattern EMAIL = Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");

	private static final Pattern PHONE = Pattern.compile("^\\d{10,11}$");

	private Validators() {
	}

	/** Chuẩn hóa email: bỏ khoảng trắng, chữ thường (DB có CHECK email = lower(email)). */
	public static String normalizeEmail(String email) {
		return email == null ? null : email.trim().toLowerCase(java.util.Locale.ROOT);
	}

	public static String normalizePhone(String phone) {
		return phone == null ? null : phone.trim();
	}

	public static String normalizeName(String name) {
		return name == null ? null : name.trim().replaceAll("\\s+", " ");
	}

	public static String checkEmail(String normalizedEmail) {
		if (normalizedEmail == null || normalizedEmail.isEmpty()) {
			return "Email không được để trống.";
		}
		if (normalizedEmail.length() > EMAIL_MAX || !EMAIL.matcher(normalizedEmail).matches()) {
			return "Định dạng email chưa hợp lệ.";
		}
		return null;
	}

	public static String checkPhone(String phone) {
		if (phone == null || phone.isEmpty()) {
			return "Số điện thoại không được để trống.";
		}
		if (!PHONE.matcher(phone).matches()) {
			return "Số điện thoại gồm 10–11 chữ số.";
		}
		return null;
	}

	public static String checkFullName(String normalizedName) {
		if (normalizedName == null || normalizedName.isEmpty()) {
			return "Họ tên không được để trống.";
		}
		if (normalizedName.length() < NAME_MIN || normalizedName.length() > NAME_MAX) {
			return "Họ tên dài từ " + NAME_MIN + " đến " + NAME_MAX + " ký tự.";
		}
		for (int i = 0; i < normalizedName.length(); i++) {
			if (Character.isISOControl(normalizedName.charAt(i))) {
				return "Họ tên chứa ký tự không hợp lệ.";
			}
		}
		return null;
	}

	/** FR-01: ít nhất 8 ký tự, có 1 số, có 1 chữ hoa. */
	public static String checkPassword(String password) {
		if (password == null || password.isEmpty()) {
			return "Mật khẩu không được để trống.";
		}
		if (password.length() < PASSWORD_MIN) {
			return "Mật khẩu cần ít nhất " + PASSWORD_MIN + " ký tự.";
		}
		if (password.getBytes(StandardCharsets.UTF_8).length > PASSWORD_MAX_BYTES) {
			return "Mật khẩu quá dài (tối đa " + PASSWORD_MAX_BYTES + " byte).";
		}
		boolean digit = false;
		boolean upper = false;
		for (int i = 0; i < password.length(); i++) {
			char c = password.charAt(i);
			if (Character.isDigit(c)) {
				digit = true;
			}
			if (Character.isUpperCase(c)) {
				upper = true;
			}
		}
		if (!digit || !upper) {
			return "Mật khẩu cần có ít nhất 1 chữ số và 1 chữ hoa.";
		}
		return null;
	}

	public static String checkDob(LocalDate dob, LocalDate today) {
		if (dob == null) {
			return null;
		}
		if (!dob.isBefore(today)) {
			return "Ngày sinh phải ở trong quá khứ.";
		}
		if (dob.isBefore(today.minusYears(120))) {
			return "Ngày sinh không hợp lệ.";
		}
		return null;
	}

	public static String checkHeightCm(BigDecimal v) {
		if (v == null) {
			return null;
		}
		if (v.compareTo(BigDecimal.valueOf(50)) < 0 || v.compareTo(BigDecimal.valueOf(260)) > 0) {
			return "Chiều cao phải từ 50 đến 260 cm.";
		}
		return null;
	}

	public static String checkWeightKg(BigDecimal v) {
		if (v == null) {
			return null;
		}
		if (v.compareTo(BigDecimal.valueOf(10)) < 0 || v.compareTo(BigDecimal.valueOf(500)) > 0) {
			return "Cân nặng phải từ 10 đến 500 kg.";
		}
		return null;
	}

	public static String checkAvatarUrl(String url) {
		if (url == null || url.isBlank()) {
			return null;
		}
		if (url.length() > 500) {
			return "Đường dẫn ảnh tối đa 500 ký tự.";
		}
		if (!(url.startsWith("https://") || url.startsWith("http://"))) {
			return "Ảnh đại diện phải là đường dẫn http(s).";
		}
		return null;
	}

	/** Gom các lỗi theo trường; bỏ qua giá trị null. */
	public static final class Errors {

		private final Map<String, String> map = new LinkedHashMap<>();

		public Errors add(String field, String message) {
			if (message != null) {
				map.putIfAbsent(field, message);
			}
			return this;
		}

		public boolean isEmpty() {
			return map.isEmpty();
		}

		public Map<String, String> asMap() {
			return map;
		}
	}
}
