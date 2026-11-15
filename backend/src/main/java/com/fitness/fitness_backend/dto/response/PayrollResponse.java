package com.fitness.fitness_backend.dto.response;

import java.math.BigDecimal;

public record PayrollResponse(
		Long id,
		Long accountId,
		String month,
		BigDecimal hoursWorked,
		Integer showsTaught,
		BigDecimal baseSalary,
		BigDecimal bonus,
		BigDecimal deductions,
		BigDecimal netSalary,
		String status,
		String note
) {}
