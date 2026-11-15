package com.fitness.fitness_backend.dto.request;

import java.math.BigDecimal;

public record SavePayrollRequest(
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
