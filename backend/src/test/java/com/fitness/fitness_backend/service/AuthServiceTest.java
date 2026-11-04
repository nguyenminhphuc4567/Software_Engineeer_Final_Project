package com.fitness.fitness_backend.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import com.fitness.fitness_backend.dto.request.LoginRequest;
import com.fitness.fitness_backend.dto.request.RegisterRequest;
import com.fitness.fitness_backend.dto.response.AuthUserResponse;
import com.fitness.fitness_backend.entity.MemberProfile;
import com.fitness.fitness_backend.entity.User;
import com.fitness.fitness_backend.repository.MemberProfileRepository;
import com.fitness.fitness_backend.repository.UserRepository;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

	@Mock
	private UserRepository userRepository;

	@Mock
	private MemberProfileRepository memberProfileRepository;

	// Cost thấp để test chạy nhanh; production dùng cost 10 (SecurityConfig)
	private final PasswordEncoder passwordEncoder = new BCryptPasswordEncoder(4);

	private AuthService authService;

	@BeforeEach
	void setUp() {
		authService = new AuthService(userRepository, memberProfileRepository, passwordEncoder);
	}

	private static RegisterRequest registerRequest(String fullName, String phone, String email, String password) {
		RegisterRequest request = new RegisterRequest();
		request.setFullName(fullName);
		request.setPhone(phone);
		request.setEmail(email);
		request.setPassword(password);
		return request;
	}

	private static RegisterRequest validRequest() {
		return registerRequest("Nguyễn Văn A", "0901234567", "  Member@Test.com ", "Password1");
	}

	private static LoginRequest loginRequest(String identifier, String password) {
		LoginRequest request = new LoginRequest();
		request.setIdentifier(identifier);
		request.setPassword(password);
		return request;
	}

	private User storedUser(String rawPassword, String status) {
		return User.builder()
				.id(7L)
				.email("member@test.com")
				.phone("0901234567")
				.passwordHash(passwordEncoder.encode(rawPassword))
				.role("MEMBER")
				.status(status)
				.build();
	}

	// ===================== ĐĂNG KÝ =====================

	@Test
	void register_validRequest_hashesPasswordAndHidesSecrets() {
		when(userRepository.existsByEmail("member@test.com")).thenReturn(false);
		when(userRepository.existsByPhone("0901234567")).thenReturn(false);
		when(userRepository.saveAndFlush(any(User.class))).thenAnswer(invocation -> {
			User saved = invocation.getArgument(0);
			saved.setId(1L);
			return saved;
		});
		when(memberProfileRepository.saveAndFlush(any(MemberProfile.class)))
				.thenAnswer(invocation -> invocation.getArgument(0));

		AuthUserResponse response = authService.register(validRequest());

		assertThat(response.id()).isEqualTo(1L);
		assertThat(response.email()).isEqualTo("member@test.com"); // đã trim và chuyển chữ thường
		assertThat(response.role()).isEqualTo("MEMBER");

		ArgumentCaptor<User> captor = ArgumentCaptor.forClass(User.class);
		verify(userRepository).saveAndFlush(captor.capture());
		String hash = captor.getValue().getPasswordHash();
		assertThat(hash).isNotEqualTo("Password1");
		assertThat(passwordEncoder.matches("Password1", hash)).isTrue();
	}

	@Test
	void register_existingEmail_throwsDuplicate() {
		when(userRepository.existsByEmail("member@test.com")).thenReturn(true);

		assertThatThrownBy(() -> authService.register(validRequest()))
				.isInstanceOf(AuthException.class)
				.extracting("code").isEqualTo(AuthErrorCode.DUPLICATE_ACCOUNT);
		verify(userRepository, never()).saveAndFlush(any());
	}

	@Test
	void register_existingPhone_throwsDuplicate() {
		when(userRepository.existsByEmail("member@test.com")).thenReturn(false);
		when(userRepository.existsByPhone("0901234567")).thenReturn(true);

		assertThatThrownBy(() -> authService.register(validRequest()))
				.isInstanceOf(AuthException.class)
				.extracting("code").isEqualTo(AuthErrorCode.DUPLICATE_ACCOUNT);
	}

	@Test
	void register_concurrentDuplicate_isMappedToDuplicate() {
		when(userRepository.existsByEmail("member@test.com")).thenReturn(false);
		when(userRepository.existsByPhone("0901234567")).thenReturn(false);
		when(userRepository.saveAndFlush(any(User.class))).thenThrow(new DataIntegrityViolationException("uq"));

		assertThatThrownBy(() -> authService.register(validRequest()))
				.isInstanceOf(AuthException.class)
				.extracting("code").isEqualTo(AuthErrorCode.DUPLICATE_ACCOUNT);
	}

	@ParameterizedTest
	@ValueSource(strings = { "Ab1cdef", "Abcdefgh", "abcdefg1" }) // ngắn, thiếu số, thiếu chữ hoa
	void register_weakPassword_isRejected(String weakPassword) {
		RegisterRequest request = registerRequest("Nguyễn Văn A", "0901234567", "a@test.com", weakPassword);

		assertThatThrownBy(() -> authService.register(request))
				.isInstanceOf(AuthException.class)
				.extracting("code").isEqualTo(AuthErrorCode.INVALID_INPUT);
		verifyNoInteractions(userRepository);
	}

	@Test
	void register_passwordLongerThan72Bytes_isRejected() {
		RegisterRequest request = registerRequest("Nguyễn Văn A", "0901234567", "a@test.com", "A1" + "a".repeat(71));

		assertThatThrownBy(() -> authService.register(request))
				.isInstanceOf(AuthException.class)
				.extracting("code").isEqualTo(AuthErrorCode.INVALID_INPUT);
	}

	@Test
	void register_missingPassword_isRejected() {
		RegisterRequest request = registerRequest("Nguyễn Văn A", "0901234567", "a@test.com", null);

		assertThatThrownBy(() -> authService.register(request))
				.isInstanceOf(AuthException.class)
				.extracting("code").isEqualTo(AuthErrorCode.INVALID_INPUT);
	}

	@ParameterizedTest
	@ValueSource(strings = { "<script>alert(1)</script>", "Robert'); DROP TABLE account;--", "   " })
	void register_dangerousOrBlankFullName_isRejected(String fullName) {
		RegisterRequest request = registerRequest(fullName, "0901234567", "a@test.com", "Password1");

		assertThatThrownBy(() -> authService.register(request))
				.isInstanceOf(AuthException.class)
				.extracting("code").isEqualTo(AuthErrorCode.INVALID_INPUT);
		verifyNoInteractions(userRepository);
	}

	@ParameterizedTest
	@ValueSource(strings = { "123", "09012345a7", "0901 234 567", "' OR '1'='1" })
	void register_invalidPhone_isRejected(String phone) {
		RegisterRequest request = registerRequest("Nguyễn Văn A", phone, "a@test.com", "Password1");

		assertThatThrownBy(() -> authService.register(request))
				.isInstanceOf(AuthException.class)
				.extracting("code").isEqualTo(AuthErrorCode.INVALID_INPUT);
	}

	@ParameterizedTest
	@ValueSource(strings = { "not-an-email", "a@b", "@test.com", "a b@test.com" })
	void register_invalidEmail_isRejected(String email) {
		RegisterRequest request = registerRequest("Nguyễn Văn A", "0901234567", email, "Password1");

		assertThatThrownBy(() -> authService.register(request))
				.isInstanceOf(AuthException.class)
				.extracting("code").isEqualTo(AuthErrorCode.INVALID_INPUT);
	}

	@Test
	void register_nullRequest_isRejected() {
		assertThatThrownBy(() -> authService.register(null))
				.isInstanceOf(AuthException.class)
				.extracting("code").isEqualTo(AuthErrorCode.INVALID_INPUT);
	}

	// ===================== ĐĂNG NHẬP =====================

	@Test
	void login_byEmail_isCaseInsensitive() {
		when(userRepository.findByEmail("member@test.com")).thenReturn(Optional.of(storedUser("Password1", "ACTIVE")));

		AuthUserResponse response = authService.login(loginRequest("  Member@Test.com ", "Password1"));

		assertThat(response.id()).isEqualTo(7L);
	}

	@Test
	void login_byPhone_succeeds() {
		when(userRepository.findByPhone("0901234567")).thenReturn(Optional.of(storedUser("Password1", "ACTIVE")));

		AuthUserResponse response = authService.login(loginRequest("0901234567", "Password1"));

		assertThat(response.email()).isEqualTo("member@test.com");
	}

	@Test
	void login_wrongPassword_and_unknownUser_shareTheSameMessage() {
		when(userRepository.findByEmail("member@test.com")).thenReturn(Optional.of(storedUser("Password1", "ACTIVE")));
		when(userRepository.findByEmail("ghost@test.com")).thenReturn(Optional.empty());

		AuthException wrongPassword = catchAuth(loginRequest("member@test.com", "WrongPass1"));
		AuthException unknownUser = catchAuth(loginRequest("ghost@test.com", "Password1"));

		assertThat(wrongPassword.getCode()).isEqualTo(AuthErrorCode.INVALID_CREDENTIALS);
		assertThat(unknownUser.getCode()).isEqualTo(AuthErrorCode.INVALID_CREDENTIALS);
		assertThat(wrongPassword.getMessage()).isEqualTo(unknownUser.getMessage());
	}

	@Test
	void login_lockedAccount_isForbidden() {
		when(userRepository.findByEmail("member@test.com")).thenReturn(Optional.of(storedUser("Password1", "LOCKED")));

		assertThat(catchAuth(loginRequest("member@test.com", "Password1")).getCode())
				.isEqualTo(AuthErrorCode.ACCOUNT_LOCKED);
	}

	@Test
	void login_blankInput_isRejected() {
		assertThat(catchAuth(loginRequest("   ", "Password1")).getCode()).isEqualTo(AuthErrorCode.INVALID_INPUT);
		assertThat(catchAuth(loginRequest("member@test.com", "")).getCode()).isEqualTo(AuthErrorCode.INVALID_INPUT);
		assertThat(catchAuth(null).getCode()).isEqualTo(AuthErrorCode.INVALID_INPUT);
	}

	@Test
	void login_sqlInjectionPayload_isTreatedAsPlainData() {
		String payload = "' OR '1'='1";

		assertThat(catchAuth(loginRequest(payload, "Password1")).getCode()).isEqualTo(AuthErrorCode.INVALID_CREDENTIALS);
		// Payload được truyền nguyên văn như một giá trị tham số, không ghép vào câu SQL
		verify(userRepository).findByPhone(payload);
	}

	private AuthException catchAuth(LoginRequest request) {
		try {
			authService.login(request);
		} catch (AuthException ex) {
			return ex;
		}
		throw new AssertionError("Expected AuthException but nothing was thrown");
	}
}