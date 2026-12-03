package com.fitness.fitness_backend.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import java.util.Map;

import com.fitness.fitness_backend.dto.request.LoginRequest;
import com.fitness.fitness_backend.dto.request.RegisterRequest;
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
	public ResponseEntity<UserDto> register(@RequestBody RegisterRequest request) {
		return ResponseEntity.status(HttpStatus.CREATED).body(auth.register(request));
	}

	@PostMapping("/login")
	public AuthResponse login(@RequestBody LoginRequest request) {
		return auth.login(request);
	}

	@PostMapping("/refresh")
	public AuthResponse refresh(@RequestBody Map<String, String> request) {
		return auth.refresh(request == null ? null : request.get("refreshToken"));
	}
}
