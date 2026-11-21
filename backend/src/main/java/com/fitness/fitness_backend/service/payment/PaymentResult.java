package com.fitness.fitness_backend.service.payment;

public record PaymentResult(boolean success, String transactionId, String errorMessage) {
	public static PaymentResult success(String txId) {
		return new PaymentResult(true, txId, null);
	}

	public static PaymentResult failed(String msg) {
		return new PaymentResult(false, null, msg);
	}
}
