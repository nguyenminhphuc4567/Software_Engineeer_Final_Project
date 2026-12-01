package com.fitness.fitness_backend.service;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.sql.Timestamp;
import java.security.SecureRandom;
import java.nio.charset.StandardCharsets;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.MailException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClient;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fitness.fitness_backend.dto.request.LoginRequest;
import com.fitness.fitness_backend.dto.request.RegisterRequest;
import com.fitness.fitness_backend.dto.request.VerifyRegistrationOtpRequest;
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
	private final NamedParameterJdbcTemplate jdbc;
	private final JavaMailSender mailSender;
	private final String mailFrom;
	private final String otpPepper;
	private final String mailProvider;
	private final String mailApiKey;
	private final SecureRandom random = new SecureRandom();

	/** Hash giả để đo thời gian so khớp khi tài khoản không tồn tại, tránh lộ email nào có trong hệ thống. */
	private final String dummyHash;

	public AuthService(AccountJdbcRepository accounts, PasswordEncoder encoder, TokenCodec tokens, LoginThrottle throttle,
			Clock clock, NamedParameterJdbcTemplate jdbc, JavaMailSender mailSender,
			@org.springframework.beans.factory.annotation.Value("${app.mail.from:no-reply@fithub.vn}") String mailFrom,
			@org.springframework.beans.factory.annotation.Value("${app.security.token-secret}") String otpPepper,
			@org.springframework.beans.factory.annotation.Value("${app.mail.provider:smtp}") String mailProvider,
			@org.springframework.beans.factory.annotation.Value("${app.mail.api-key:}") String mailApiKey) {
		this.accounts = accounts;
		this.encoder = encoder;
		this.tokens = tokens;
		this.throttle = throttle;
		this.clock = clock;
		this.jdbc = jdbc;
		this.mailSender = mailSender;
		this.mailFrom = mailFrom;
		this.otpPepper = otpPepper;
		this.mailProvider = mailProvider;
		this.mailApiKey = mailApiKey;
		this.dummyHash = encoder.encode("dummy-password-for-timing");
	}

	/** Gửi mã OTP; chỉ lưu thông tin chờ xác minh, chưa tạo tài khoản hoạt động. */
	@Transactional
	public void requestRegistrationOtp(RegisterRequest req) {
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

		var pending = jdbc.query("SELECT sent_at FROM email_registration_otp WHERE email = :email",
				new MapSqlParameterSource("email", email), (rs, i) -> rs.getTimestamp("sent_at")).stream().findFirst();
		if (pending.isPresent() && pending.get().toInstant().isAfter(Instant.now(clock).minusSeconds(60))) {
			throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "Vui lòng đợi 60 giây trước khi gửi mã mới.");
		}

		String otp = String.format("%06d", random.nextInt(1_000_000));
		Instant now = Instant.now(clock);
		jdbc.update("""
				INSERT INTO email_registration_otp (email, phone, password_hash, full_name, otp_hash, expires_at, attempts, sent_at)
				VALUES (:email, :phone, :password, :name, :otp, :expires, 0, :sent)
				ON CONFLICT (email) DO UPDATE SET phone = EXCLUDED.phone, password_hash = EXCLUDED.password_hash,
				full_name = EXCLUDED.full_name, otp_hash = EXCLUDED.otp_hash, expires_at = EXCLUDED.expires_at,
				attempts = 0, sent_at = EXCLUDED.sent_at
				""", new MapSqlParameterSource().addValue("email", email).addValue("phone", phone)
				.addValue("password", encoder.encode(req.password())).addValue("name", name)
				.addValue("otp", otpHash(email, otp)).addValue("expires", Timestamp.from(now.plusSeconds(600)))
				.addValue("sent", Timestamp.from(now)));

		String emailText = "Mã OTP đăng ký FitHub của bạn là: " + otp
				+ "\nMã có hiệu lực trong 10 phút. Không chia sẻ mã này với bất kỳ ai.";
		try {
			if ("resend".equalsIgnoreCase(mailProvider)) {
				if (mailApiKey.isBlank()) {
					throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE,
							"Chưa cấu hình email OTP. Hãy đặt MAIL_PROVIDER=resend và RESEND_API_KEY cho backend.");
				}
				RestClient.create("https://api.resend.com").post().uri("/emails")
						.header("Authorization", "Bearer " + mailApiKey)
						.body(Map.of("from", mailFrom, "to", List.of(email), "subject", "Mã xác minh đăng ký FitHub", "text", emailText))
						.retrieve().toBodilessEntity();
			} else {
				SimpleMailMessage message = new SimpleMailMessage();
				message.setFrom(mailFrom);
				message.setTo(email);
				message.setSubject("Mã xác minh đăng ký FitHub");
				message.setText(emailText);
				mailSender.send(message);
			}
		} catch (ApiException ex) {
			throw ex;
		} catch (MailException | RestClientException ex) {
			throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE,
					"Không gửi được email OTP. Kiểm tra cấu hình email của backend rồi thử lại.");
		}
	}

	/** Xác minh mã một lần rồi mới tạo tài khoản MEMBER. */
	@Transactional(noRollbackFor = ApiException.class)
	public UserDto verifyRegistrationOtp(VerifyRegistrationOtpRequest req) {
		if (req == null || req.email() == null || req.otp() == null || !req.otp().matches("\\d{6}")) {
			throw ApiException.badRequest("Vui lòng nhập email và mã OTP gồm 6 chữ số.", Map.of("otp", "Mã OTP gồm 6 chữ số."));
		}
		String email = Validators.normalizeEmail(req.email());
		var rows = jdbc.query("SELECT email, phone, password_hash, full_name, otp_hash, expires_at, attempts FROM email_registration_otp WHERE email = :email FOR UPDATE",
				new MapSqlParameterSource("email", email), (rs, i) -> new PendingRegistration(
						rs.getString("email"), rs.getString("phone"), rs.getString("password_hash"), rs.getString("full_name"),
						rs.getString("otp_hash"), rs.getTimestamp("expires_at").toInstant(), rs.getInt("attempts")));
		if (rows.isEmpty()) throw ApiException.badRequest("Mã xác minh không tồn tại hoặc đã được sử dụng. Hãy đăng ký lại.", Map.of());
		PendingRegistration pending = rows.get(0);
		if (pending.expiresAt().isBefore(Instant.now(clock))) {
			jdbc.update("DELETE FROM email_registration_otp WHERE email = :email", new MapSqlParameterSource("email", email));
			throw ApiException.badRequest("Mã OTP đã hết hạn. Hãy yêu cầu gửi mã mới.", Map.of());
		}
		if (pending.attempts() >= 5) throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "Bạn đã nhập sai mã quá 5 lần. Hãy yêu cầu mã mới.");
		if (!java.security.MessageDigest.isEqual(pending.otpHash().getBytes(StandardCharsets.US_ASCII), otpHash(email, req.otp()).getBytes(StandardCharsets.US_ASCII))) {
			jdbc.update("UPDATE email_registration_otp SET attempts = attempts + 1 WHERE email = :email", new MapSqlParameterSource("email", email));
			throw ApiException.badRequest("Mã OTP không chính xác.", Map.of("otp", "Mã OTP không chính xác."));
		}
		if (accounts.existsByEmail(email) || accounts.existsByPhone(pending.phone())) {
			jdbc.update("DELETE FROM email_registration_otp WHERE email = :email", new MapSqlParameterSource("email", email));
			throw new ApiException(HttpStatus.CONFLICT, "Email hoặc số điện thoại đã được đăng ký.");
		}
		long id = accounts.insertAccount(email, pending.phone(), pending.passwordHash(), "MEMBER");
		accounts.insertMemberProfile(id, pending.fullName());
		jdbc.update("DELETE FROM email_registration_otp WHERE email = :email", new MapSqlParameterSource("email", email));
		return accounts.findProfile(id).orElseThrow(() -> new IllegalStateException("Không đọc lại được tài khoản vừa tạo."));
	}

	private record PendingRegistration(String email, String phone, String passwordHash, String fullName, String otpHash,
			Instant expiresAt, int attempts) {}

	private String otpHash(String email, String otp) {
		try {
			Mac mac = Mac.getInstance("HmacSHA256");
			mac.init(new SecretKeySpec(otpPepper.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
			return HexFormat.of().formatHex(mac.doFinal((email + ":" + otp).getBytes(StandardCharsets.UTF_8)));
		} catch (java.security.GeneralSecurityException e) {
			throw new IllegalStateException("Không thể mã hóa mã OTP.", e);
		}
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
		String token = tokens.issue(account.id(), account.role());
		Instant exp = Instant.ofEpochSecond(tokens.expiresAtEpochSecond(Instant.now(clock).getEpochSecond()));
		UserDto user = accounts.findProfile(account.id()).orElseThrow();
		return new AuthResponse(token, exp, user);
	}

	LocalDate today() {
		return LocalDate.now(clock);
	}
}
