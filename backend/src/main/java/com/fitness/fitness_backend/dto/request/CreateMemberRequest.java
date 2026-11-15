package com.fitness.fitness_backend.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

public record CreateMemberRequest(
		@NotBlank(message = "Tên không được để trống") String name,
		@NotBlank(message = "Email không được để trống") @Email(message = "Email không hợp lệ") String email,
		@NotBlank(message = "Số điện thoại không được để trống") String phone
) {}
