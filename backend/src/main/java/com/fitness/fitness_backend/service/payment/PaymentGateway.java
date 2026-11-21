package com.fitness.fitness_backend.service.payment;

import java.math.BigDecimal;

/**
 * Interface trừu tượng cổng thanh toán theo DIP (Dependency Inversion Principle) như thiết kế trong báo cáo kiến trúc.
 */
public interface PaymentGateway {

	PaymentResult charge(long memberId, long planId, BigDecimal amount, String method, boolean simulateFailure);

	RefundResult refund(long invoiceId, BigDecimal amount, String reason);
}
