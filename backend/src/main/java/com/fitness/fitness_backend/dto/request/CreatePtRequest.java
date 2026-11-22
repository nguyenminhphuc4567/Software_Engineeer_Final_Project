package com.fitness.fitness_backend.dto.request;

import java.math.BigDecimal;
import java.util.List;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CreatePtRequest(
		@NotBlank(message = "Họ tên không được để trống") String name,
		@NotBlank(message = "Email không được để trống") @Email(message = "Email không đúng định dạng") String email,
		@NotBlank(message = "Số điện thoại không được để trống") String phone,
		@NotBlank(message = "Mật khẩu không được để trống") @Size(min = 8, message = "Mật khẩu tối thiểu 8 ký tự") String password,
		List<String> specialties,
		String bio,
		String gender,
		BigDecimal price,
		Integer experienceYears,
		BigDecimal baseSalary,
		BigDecimal showRate,
		String avatar
) {}
