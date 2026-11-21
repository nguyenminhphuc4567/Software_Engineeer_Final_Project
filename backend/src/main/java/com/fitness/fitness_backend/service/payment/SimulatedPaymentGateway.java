package com.fitness.fitness_backend.service.payment;

import java.math.BigDecimal;
import org.springframework.stereotype.Component;

/**
 * Hiện thực cổng thanh toán giả lập cho môi trường hiện tại (UC-05).
 * Hỗ trợ demo luồng chính (thành công) và ngoại lệ UC-05 AF-3 (thanh toán thất bại).
 */
@Component
public class SimulatedPaymentGateway implements PaymentGateway {

	@Override
	public PaymentResult charge(long memberId, long planId, BigDecimal amount, String method, boolean simulateFailure) {
		if (simulateFailure) {
			return PaymentResult.failed("Cổng thanh toán giả lập từ chối: Thẻ/Tài khoản không đủ số dư hoặc giao dịch bị hủy (UC-05 AF-3).");
		}
		return PaymentResult.success("SIM-" + System.currentTimeMillis());
	}

	@Override
	public RefundResult refund(long invoiceId, BigDecimal amount, String reason) {
		return RefundResult.success("REFUND-" + System.currentTimeMillis());
	}
}
