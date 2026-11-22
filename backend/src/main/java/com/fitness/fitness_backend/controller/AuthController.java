package com.fitness.fitness_backend.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.fitness.fitness_backend.dto.request.LoginRequest;
import com.fitness.fitness_backend.dto.request.RegisterRequest;
import com.fitness.fitness_backend.dto.request.RegisterPtRequest;
import com.fitness.fitness_backend.dto.response.AuthResponse;
import com.fitness.fitness_backend.dto.response.PtApplicationResponse;
import com.fitness.fitness_backend.dto.response.UserDto;
import com.fitness.fitness_backend.service.AuthService;
import com.fitness.fitness_backend.service.PtRegistrationService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

	private final AuthService auth;
	private final PtRegistrationService ptRegistrationService;

	public AuthController(AuthService auth, PtRegistrationService ptRegistrationService) {
		this.auth = auth;
		this.ptRegistrationService = ptRegistrationService;
	}

	@PostMapping("/register")
	public ResponseEntity<UserDto> register(@RequestBody RegisterRequest request) {
		return ResponseEntity.status(HttpStatus.CREATED).body(auth.register(request));
	}

	@PostMapping("/register/pt")
	public ResponseEntity<PtApplicationResponse> registerPt(@Valid @RequestBody RegisterPtRequest request) {
		return ResponseEntity.status(HttpStatus.CREATED).body(ptRegistrationService.register(request));
	}

	@PostMapping("/login")
	public AuthResponse login(@RequestBody LoginRequest request) {
		return auth.login(request);
	}
}
