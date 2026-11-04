package com.fitness.fitness_backend.service;

/** Lỗi nghiệp vụ của module xác thực. */
public class AuthException extends RuntimeException {

	private final AuthErrorCode code;

	public AuthException(AuthErrorCode code, String message) {
		super(message);
		this.code = code;
	}

	public AuthErrorCode getCode() {
		return code;
	}
}