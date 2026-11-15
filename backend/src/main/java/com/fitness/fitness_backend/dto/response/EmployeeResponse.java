package com.fitness.fitness_backend.dto.response;

import java.math.BigDecimal;

public record EmployeeResponse(
		String id,
		Long accountId,
		String name,
		String email,
		String phone,
		String employeeType,
		String employmentType,
		String position,
		BigDecimal baseSalary,
		BigDecimal hourlyRate,
		BigDecimal showRate,
		String status
) {}
