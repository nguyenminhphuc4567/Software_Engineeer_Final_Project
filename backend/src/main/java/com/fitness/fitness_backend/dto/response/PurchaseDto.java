package com.fitness.fitness_backend.dto.response;

import java.math.BigDecimal;
import java.time.LocalDate;

/** Một giao dịch (payment_invoice). method: CASH | TRANSFER | SIMULATED. status: PAID | PENDING. */
public record PurchaseDto(long id, String code, long membershipId, String itemName, BigDecimal amount, String method,
		String status, LocalDate paidAt) {
}
