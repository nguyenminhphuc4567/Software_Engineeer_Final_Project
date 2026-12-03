package com.fitness.fitness_backend.service;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Optional;

import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fitness.fitness_backend.dto.request.LoginRequest;
import com.fitness.fitness_backend.dto.request.RegisterRequest;
import com.fitness.fitness_backend.dto.response.AuthResponse;
import com.fitness.fitness_backend.dto.response.UserDto;
import com.fitness.fitness_backend.exception.ApiException;
import com.fitness.fitness_backend.repository.jdbc.AccountJdbcRepository;
import com.fitness.fitness_backend.repository.jdbc.AccountJdbcRepository.AccountRow;
import com.fitness.fitness_backend.security.LoginThrottle;
import com.fitness.fitness_backend.security.TokenCodec;
import com.fitness.fitness_backend.validation.Validators;

@Service
public class AuthService {

	static final String INVALID_CREDENTIALS = "Email/SĐT hoặc mật khẩu không chính xác.";

	private final AccountJdbcRepository accounts;

	private final PasswordEncoder encoder;

	private final TokenCodec tokens;

	private final LoginThrottle throttle;

	private final Clock clock;

	/** Hash giả để đo thời gian so khớp khi tài khoản không tồn tại, tránh lộ email nào có trong hệ thống. */
	private final String dummyHash;

	public AuthService(AccountJdbcRepository accounts, PasswordEncoder encoder, TokenCodec tokens, LoginThrottle throttle,
			Clock clock) {
		this.accounts = accounts;
		this.encoder = encoder;
		this.tokens = tokens;
		this.throttle = throttle;
		this.clock = clock;
		this.dummyHash = encoder.encode("dummy-password-for-timing");
	}

	/** FR-01: tạo tài khoản MEMBER. Role luôn do server gán, không đọc từ request. */
	@Transactional
	public UserDto register(RegisterRequest req) {
		if (req == null) {
			throw ApiException.badRequest("Thiếu dữ liệu đăng ký.", java.util.Map.of());
		}
		String name = Validators.normalizeName(req.fullName());
		String email = Validators.normalizeEmail(req.email());
		String phone = Validators.normalizePhone(req.phone());

		Validators.Errors errors = new Validators.Errors()
				.add("fullName", Validators.checkFullName(name))
				.add("phone", Validators.checkPhone(phone))
				.add("email", Validators.checkEmail(email))
				.add("password", Validators.checkPassword(req.password()));
		if (!errors.isEmpty()) {
			throw ApiException.badRequest("Thông tin đăng ký chưa hợp lệ.", errors.asMap());
		}

		Validators.Errors dup = new Validators.Errors();
		if (accounts.existsByEmail(email)) {
			dup.add("email", "Email này đã được đăng ký.");
		}
		if (accounts.existsByPhone(phone)) {
			dup.add("phone", "Số điện thoại này đã được đăng ký.");
		}
		if (!dup.isEmpty()) {
			throw new ApiException(HttpStatus.CONFLICT, "Tài khoản đã tồn tại.", dup.asMap());
		}

		long id = accounts.insertAccount(email, phone, encoder.encode(req.password()), "MEMBER");
		accounts.insertMemberProfile(id, name);
		return accounts.findProfile(id).orElseThrow(() -> new IllegalStateException("Không đọc lại được tài khoản vừa tạo."));
	}

	/** FR-02: đăng nhập bằng email hoặc SĐT. Thông báo lỗi giống nhau cho "không tồn tại" và "sai mật khẩu". */
	public AuthResponse login(LoginRequest req) {
		if (req == null || req.identifier() == null || req.identifier().isBlank() || req.password() == null
				|| req.password().isEmpty()) {
			throw ApiException.badRequest("Vui lòng nhập đầy đủ Email/SĐT và mật khẩu.", java.util.Map.of());
		}
		String identifier = req.identifier().trim();
		if (identifier.length() > Validators.EMAIL_MAX || req.password().length() > 200) {
			throw ApiException.unauthorized(INVALID_CREDENTIALS);
		}
		boolean byEmail = identifier.contains("@");
		String key = byEmail ? Validators.normalizeEmail(identifier) : identifier;

		if (throttle.isBlocked(key)) {
			throw new ApiException(HttpStatus.TOO_MANY_REQUESTS,
					"Bạn đã nhập sai quá nhiều lần. Vui lòng thử lại sau 15 phút.");
		}

		Optional<AccountRow> found = byEmail ? accounts.findByEmail(key) : accounts.findByPhone(key);
		boolean matches = encoder.matches(req.password(), found.map(AccountRow::passwordHash).orElse(dummyHash));
		if (found.isEmpty() || !matches) {
			throttle.recordFailure(key);
			throw ApiException.unauthorized(INVALID_CREDENTIALS);
		}

		AccountRow account = found.get();
		if ("LOCKED".equals(account.status())) {
			throw ApiException.forbidden("Tài khoản của bạn đã bị khóa. Vui lòng liên hệ quầy lễ tân.");
		}
		if (!"ACTIVE".equals(account.status())) {
			throw ApiException.forbidden("Tài khoản chưa được kích hoạt.");
		}

		throttle.reset(key);
		UserDto user = accounts.findProfile(account.id()).orElseThrow();
		return issueSession(account.id(), account.role(), user);
	}

	/** Cấp access token mới từ refresh token, đồng thời xác nhận tài khoản còn hoạt động. */
	public AuthResponse refresh(String refreshToken) {
		TokenCodec.Verified verified = tokens.verifyRefresh(refreshToken)
				.orElseThrow(() -> ApiException.unauthorized("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại."));
		AccountRow account = accounts.findById(verified.accountId())
				.filter(a -> "ACTIVE".equals(a.status()) && a.role().equals(verified.role()))
				.orElseThrow(() -> ApiException.unauthorized("Tài khoản không còn hoạt động. Vui lòng đăng nhập lại."));
		UserDto user = accounts.findProfile(account.id()).orElseThrow();
		return issueSession(account.id(), account.role(), user);
	}

	private AuthResponse issueSession(long accountId, String role, UserDto user) {
		long now = Instant.now(clock).getEpochSecond();
		return new AuthResponse(tokens.issueAccess(accountId, role),
				Instant.ofEpochSecond(tokens.accessExpiresAtEpochSecond(now)), tokens.issueRefresh(accountId, role),
				Instant.ofEpochSecond(tokens.refreshExpiresAtEpochSecond(now)), user);
	}

	LocalDate today() {
		return LocalDate.now(clock);
	}
}
