package com.fitness.fitness_backend.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import com.fitness.fitness_backend.dto.response.ApiError;
import com.fitness.fitness_backend.service.AuthException;


@RestControllerAdvice
public class GlobalExceptionHandler {

	@ExceptionHandler(AuthException.class)
	public ResponseEntity<ApiError> handleAuth(AuthException ex) {
		HttpStatus status = switch (ex.getCode()) {
			case INVALID_INPUT -> HttpStatus.BAD_REQUEST;
			case DUPLICATE_ACCOUNT -> HttpStatus.CONFLICT;
			case INVALID_CREDENTIALS -> HttpStatus.UNAUTHORIZED;
			case ACCOUNT_LOCKED -> HttpStatus.FORBIDDEN;
		};
		return ResponseEntity.status(status).body(new ApiError(ex.getCode().name(), ex.getMessage()));
	}


	/** Body rỗng hoặc JSON sai cú pháp. */
	@ExceptionHandler(HttpMessageNotReadableException.class)
	public ResponseEntity<ApiError> handleUnreadable(HttpMessageNotReadableException ex) {
		return ResponseEntity.badRequest()
				.body(new ApiError("INVALID_REQUEST_BODY", "Dữ liệu gửi lên không đúng định dạng"));
	}
}