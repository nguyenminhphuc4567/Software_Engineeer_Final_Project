package com.fitness.fitness_backend.exception;

import java.util.Collections;
import java.util.Map;

import org.springframework.http.HttpStatus;

/** Lỗi nghiệp vụ/đầu vào trả về cho client dưới dạng JSON {message, errors}. */
public class ApiException extends RuntimeException {

	private final HttpStatus status;

	private final Map<String, String> fieldErrors;

	public ApiException(HttpStatus status, String message) {
		this(status, message, Collections.emptyMap());
	}

	public ApiException(HttpStatus status, String message, Map<String, String> fieldErrors) {
		super(message);
		this.status = status;
		this.fieldErrors = fieldErrors == null ? Collections.emptyMap() : fieldErrors;
	}

	public HttpStatus getStatus() {
		return status;
	}

	public Map<String, String> getFieldErrors() {
		return fieldErrors;
	}

	public static ApiException badRequest(String message, Map<String, String> fieldErrors) {
		return new ApiException(HttpStatus.BAD_REQUEST, message, fieldErrors);
	}

	public static ApiException notFound(String message) {
		return new ApiException(HttpStatus.NOT_FOUND, message);
	}

	public static ApiException conflict(String message) {
		return new ApiException(HttpStatus.CONFLICT, message);
	}

	public static ApiException forbidden(String message) {
		return new ApiException(HttpStatus.FORBIDDEN, message);
	}

	public static ApiException unauthorized(String message) {
		return new ApiException(HttpStatus.UNAUTHORIZED, message);
	}
}
