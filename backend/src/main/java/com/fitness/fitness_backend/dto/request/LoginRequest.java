package com.fitness.fitness_backend.dto.request;

import lombok.Data;

@Data
public class LoginRequest {

	/** Email hoặc số điện thoại (FR-02). */
	private String identifier;

	private String password;
}