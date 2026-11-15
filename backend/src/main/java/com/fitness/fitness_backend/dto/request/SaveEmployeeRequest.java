package com.fitness.fitness_backend.dto.request;

import java.math.BigDecimal;

public record SaveEmployeeRequest(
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
