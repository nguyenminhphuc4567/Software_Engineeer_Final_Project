package com.fitness.fitness_backend.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.fitness.fitness_backend.dto.request.LoginRequest;
import com.fitness.fitness_backend.dto.request.RegisterRequest;
import com.fitness.fitness_backend.dto.request.VerifyRegistrationOtpRequest;
import com.fitness.fitness_backend.dto.response.AuthResponse;
import com.fitness.fitness_backend.dto.response.UserDto;
import com.fitness.fitness_backend.service.AuthService;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

	private final AuthService auth;

	public AuthController(AuthService auth) {
		this.auth = auth;
	}

	@PostMapping("/register")
	public ResponseEntity<java.util.Map<String, String>> register(@RequestBody RegisterRequest request) {
		auth.requestRegistrationOtp(request);
		return ResponseEntity.status(HttpStatus.ACCEPTED).body(java.util.Map.of("message", "Mã OTP đã được gửi tới email của bạn."));
	}

	@PostMapping("/register/verify")
	public ResponseEntity<UserDto> verifyRegistrationOtp(@RequestBody VerifyRegistrationOtpRequest request) {
		return ResponseEntity.status(HttpStatus.CREATED).body(auth.verifyRegistrationOtp(request));
	}

	@PostMapping("/login")
	public AuthResponse login(@RequestBody LoginRequest request) {
		return auth.login(request);
	}
}
