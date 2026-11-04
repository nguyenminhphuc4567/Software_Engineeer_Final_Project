package com.fitness.fitness_backend.service;

import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.Optional;
import java.util.regex.Pattern;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fitness.fitness_backend.dto.request.LoginRequest;
import com.fitness.fitness_backend.dto.request.RegisterRequest;
import com.fitness.fitness_backend.dto.response.AuthUserResponse;
import com.fitness.fitness_backend.entity.MemberProfile;
import com.fitness.fitness_backend.entity.User;
import com.fitness.fitness_backend.repository.MemberProfileRepository;
import com.fitness.fitness_backend.repository.UserRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class AuthService {

	private static final int PASSWORD_MIN_LENGTH = 8;       // FR-01
	private static final int PASSWORD_MAX_BYTES = 72;       // bcrypt chỉ dùng tối đa 72 byte
	private static final int FULL_NAME_MAX_LENGTH = 120;
	private static final int EMAIL_MAX_LENGTH = 255;
	private static final String ROLE_MEMBER = "MEMBER";
	private static final String STATUS_ACTIVE = "ACTIVE";

	private static final Pattern EMAIL_PATTERN = Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");
	private static final Pattern PHONE_PATTERN = Pattern.compile("^\\d{10,11}$");
	// Chỉ cho chữ cái (có dấu tiếng Việt), khoảng trắng, dấu chấm, nháy đơn, gạch nối: chặn <script>, SQL
	private static final Pattern FULL_NAME_PATTERN = Pattern.compile("^[\\p{L}\\p{M} .'-]+$");

	private final UserRepository userRepository;

	private final MemberProfileRepository memberProfileRepository;

	private final PasswordEncoder passwordEncoder;

	@Transactional(rollbackFor = Exception.class)
	public AuthUserResponse register(RegisterRequest request) {
		if (request == null) {
			throw invalidInput("Thiếu thông tin đăng ký");
		}
		String fullName = trimToNull(request.getFullName());
		String phone = trimToNull(request.getPhone());
		String email = request.getEmail() == null ? null : request.getEmail().trim().toLowerCase(Locale.ROOT);
		String password = request.getPassword();

		validateFullName(fullName);
		validatePhone(phone);
		validateEmail(email);
		validatePassword(password);

		if (userRepository.existsByEmail(email) || userRepository.existsByPhone(phone)) {
			throw duplicateAccount();
		}

		User user = User.builder()
				.email(email)
				.phone(phone)
				.passwordHash(passwordEncoder.encode(password))
				.role(ROLE_MEMBER)
				.build();
		try {
			User saved = userRepository.saveAndFlush(user);
			memberProfileRepository.saveAndFlush(
					MemberProfile.builder().accountId(saved.getId()).fullName(fullName).build());
			return toResponse(saved);
		} catch (DataIntegrityViolationException e) {
			// Hai người đăng ký cùng lúc: ràng buộc UNIQUE ở CSDL là chốt chặn cuối
			throw duplicateAccount();
		}
	}

	@Transactional(readOnly = true)
	public AuthUserResponse login(LoginRequest request) {
		if (request == null || isBlank(request.getIdentifier()) || isBlank(request.getPassword())) {
			throw invalidInput("Vui lòng nhập email/SĐT và mật khẩu");
		}
		String identifier = request.getIdentifier().trim();
		Optional<User> found = identifier.contains("@")
				? userRepository.findByEmail(identifier.toLowerCase(Locale.ROOT))
				: userRepository.findByPhone(identifier);

		// Sai tài khoản và sai mật khẩu dùng chung một thông báo (không lộ tài khoản có tồn tại)
		User user = found
				.filter(account -> passwordEncoder.matches(request.getPassword(), account.getPasswordHash()))
				.orElseThrow(() -> new AuthException(AuthErrorCode.INVALID_CREDENTIALS,
						"Email/SĐT hoặc mật khẩu không đúng"));

		if (!STATUS_ACTIVE.equals(user.getStatus())) {
			throw new AuthException(AuthErrorCode.ACCOUNT_LOCKED, "Tài khoản chưa được kích hoạt hoặc đã bị khóa");
		}
		return toResponse(user);
	}

	// ---------- validate ----------

	private void validateFullName(String fullName) {
		if (fullName == null) {
			throw invalidInput("Họ tên không được để trống");
		}
		if (fullName.length() > FULL_NAME_MAX_LENGTH || !FULL_NAME_PATTERN.matcher(fullName).matches()) {
			throw invalidInput("Họ tên chỉ gồm chữ cái, khoảng trắng và tối đa 120 ký tự");
		}
	}

	private void validatePhone(String phone) {
		if (phone == null || !PHONE_PATTERN.matcher(phone).matches()) {
			throw invalidInput("Số điện thoại gồm 10 đến 11 chữ số");
		}
	}

	private void validateEmail(String email) {
		if (email == null || email.length() > EMAIL_MAX_LENGTH || !EMAIL_PATTERN.matcher(email).matches()) {
			throw invalidInput("Định dạng email chưa hợp lệ");
		}
	}

	private void validatePassword(String password) {
		if (password == null || password.isEmpty()) {
			throw invalidInput("Mật khẩu không được để trống");
		}
		if (password.length() < PASSWORD_MIN_LENGTH) {
			throw invalidInput("Mật khẩu phải có ít nhất 8 ký tự");
		}
		if (password.getBytes(StandardCharsets.UTF_8).length > PASSWORD_MAX_BYTES) {
			throw invalidInput("Mật khẩu quá dài (tối đa 72 byte)");
		}
		if (password.chars().noneMatch(Character::isDigit)) {
			throw invalidInput("Mật khẩu phải có ít nhất 1 chữ số");
		}
		if (password.chars().noneMatch(Character::isUpperCase)) {
			throw invalidInput("Mật khẩu phải có ít nhất 1 chữ hoa");
		}
	}

	// ---------- helper ----------

	private static AuthException invalidInput(String message) {
		return new AuthException(AuthErrorCode.INVALID_INPUT, message);
	}

	private static AuthException duplicateAccount() {
		return new AuthException(AuthErrorCode.DUPLICATE_ACCOUNT, "Email hoặc số điện thoại đã được sử dụng");
	}

	private static AuthUserResponse toResponse(User user) {
		return new AuthUserResponse(user.getId(), user.getEmail(), user.getPhone(), user.getRole());
	}

	private static String trimToNull(String value) {
		if (value == null) {
			return null;
		}
		String trimmed = value.trim();
		return trimmed.isEmpty() ? null : trimmed;
	}

	private static boolean isBlank(String value) {
		return value == null || value.isBlank();
	}
}