package com.fitness.fitness_backend.controller;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import com.fitness.fitness_backend.dto.request.LoginRequest;
import com.fitness.fitness_backend.dto.request.RegisterRequest;
import com.fitness.fitness_backend.dto.response.AuthUserResponse;
import com.fitness.fitness_backend.service.AuthErrorCode;
import com.fitness.fitness_backend.service.AuthException;
import com.fitness.fitness_backend.service.AuthService;

@ExtendWith(MockitoExtension.class)
class AuthControllerTest {

	private static final String REGISTER_BODY = """
			{"fullName":"Nguyễn Văn A","phone":"0901234567","email":"a@test.com","password":"Password1"}
			""";
	private static final String LOGIN_BODY = """
			{"identifier":"a@test.com","password":"Password1"}
			""";

	@Mock
	private AuthService authService;

	private MockMvc mockMvc;

	@BeforeEach
	void setUp() {
		mockMvc = MockMvcBuilders.standaloneSetup(new AuthController(authService))
				.setControllerAdvice(new GlobalExceptionHandler())
				.build();
	}

	@Test
	void register_success_returns201WithoutSecrets() throws Exception {
		when(authService.register(any(RegisterRequest.class)))
				.thenReturn(new AuthUserResponse(1L, "a@test.com", "0901234567", "MEMBER"));

		mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON).content(REGISTER_BODY))
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.email").value("a@test.com"))
				.andExpect(jsonPath("$.passwordHash").doesNotExist())
				.andExpect(jsonPath("$.password").doesNotExist());
	}

	@Test
	void register_duplicate_returns409() throws Exception {
		when(authService.register(any(RegisterRequest.class)))
				.thenThrow(new AuthException(AuthErrorCode.DUPLICATE_ACCOUNT, "Email hoặc số điện thoại đã được sử dụng"));

		mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON).content(REGISTER_BODY))
				.andExpect(status().isConflict())
				.andExpect(jsonPath("$.code").value("DUPLICATE_ACCOUNT"));
	}

	@Test
	void register_invalidInput_returns400() throws Exception {
		when(authService.register(any(RegisterRequest.class)))
				.thenThrow(new AuthException(AuthErrorCode.INVALID_INPUT, "Mật khẩu phải có ít nhất 8 ký tự"));

		mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON).content(REGISTER_BODY))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.code").value("INVALID_INPUT"));
	}

	@Test
	void login_success_returns200() throws Exception {
		when(authService.login(any(LoginRequest.class)))
				.thenReturn(new AuthUserResponse(1L, "a@test.com", "0901234567", "MEMBER"));

		mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON).content(LOGIN_BODY))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.role").value("MEMBER"));
	}

	@Test
	void login_wrongCredentials_returns401() throws Exception {
		when(authService.login(any(LoginRequest.class)))
				.thenThrow(new AuthException(AuthErrorCode.INVALID_CREDENTIALS, "Email/SĐT hoặc mật khẩu không đúng"));

		mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON).content(LOGIN_BODY))
				.andExpect(status().isUnauthorized())
				.andExpect(jsonPath("$.code").value("INVALID_CREDENTIALS"));
	}

	@Test
	void login_lockedAccount_returns403() throws Exception {
		when(authService.login(any(LoginRequest.class)))
				.thenThrow(new AuthException(AuthErrorCode.ACCOUNT_LOCKED, "Tài khoản đã bị khóa"));

		mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON).content(LOGIN_BODY))
				.andExpect(status().isForbidden());
	}

	@Test
	void malformedJson_returns400() throws Exception {
		mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON).content("{abc"))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.code").value("INVALID_REQUEST_BODY"));
	}

	@Test
	void emptyBody_returns400() throws Exception {
		mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON))
				.andExpect(status().isBadRequest());
	}
}