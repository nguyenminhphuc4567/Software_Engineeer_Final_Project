package com.fitness.fitness_backend.dto.response;

import java.math.BigDecimal;
import java.time.LocalDate;

public record StaffPaymentDto(
		long id,
		String code,
		long membershipId,
		long memberId,
		String memberName,
		String memberPhone,
		String planName,
		BigDecimal amount,
		String method,
		String status,
		LocalDate createdDate,
		LocalDate paidDate
) {}
