package com.fitness.fitness_backend.service.payment;

public record RefundResult(boolean success, String refundId, String errorMessage) {
	public static RefundResult success(String refId) {
		return new RefundResult(true, refId, null);
	}

	public static RefundResult failed(String msg) {
		return new RefundResult(false, null, msg);
	}
}
