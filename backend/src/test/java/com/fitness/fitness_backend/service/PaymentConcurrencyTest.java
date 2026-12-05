package com.fitness.fitness_backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpStatus;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.fitness.fitness_backend.dto.request.RegisterMembershipRequest;
import com.fitness.fitness_backend.dto.response.RegisterMembershipResponse;
import com.fitness.fitness_backend.dto.response.StaffPaymentDto;
import com.fitness.fitness_backend.exception.ApiException;
import com.fitness.fitness_backend.repository.jdbc.AccountJdbcRepository;

@SpringBootTest
@ActiveProfiles({ "dev", "test" })
@Transactional
class PaymentConcurrencyTest {

	@Autowired
	private MembershipService membershipService;

	@Autowired
	private StaffPaymentService staffPaymentService;

	@Autowired
	private AccountJdbcRepository accounts;

	private long testMemberId() {
		return accounts.findByEmail("member1@fithub.vn")
				.orElseThrow(() -> new IllegalStateException("Thiếu tài khoản mẫu member1@fithub.vn"))
				.id();
	}

	@Test
	@DisplayName("UC-05 AF-3: Giả lập thanh toán thất bại trả về lỗi và ghi nhận ngoại lệ")
	void testSimulateFailureAF3() {
		long memberId = testMemberId();
		RegisterMembershipRequest req = new RegisterMembershipRequest(1L, "SIMULATED", "REPLACE", true);
		ApiException ex = assertThrows(ApiException.class, () -> membershipService.register(memberId, req));
		assertTrue(ex.getMessage().contains("UC-05 AF-3") || ex.getMessage().contains("từ chối"));
	}

	@Test
	@DisplayName("CASH tạo hóa đơn PENDING và gói PENDING, chỉ kích hoạt khi Staff confirm")
	void testCashPendingAndStaffConfirm() {
		long memberId = testMemberId();
		RegisterMembershipRequest req = new RegisterMembershipRequest(1L, "CASH", "REPLACE", false);
		RegisterMembershipResponse res = membershipService.register(memberId, req);

		assertNotNull(res.purchase());
		assertEquals("PENDING", res.purchase().status());
		assertEquals("PENDING", res.membership().status());

		StaffPaymentDto confirmed = staffPaymentService.confirmPayment(res.purchase().id());
		assertEquals("PAID", confirmed.status());
	}

	@Test
	@DisplayName("Chống xác nhận đúp: xác nhận lần 2 trên cùng một hóa đơn bị ném CONFLICT 409")
	void testDoubleConfirmThrowsConflict() {
		long memberId = testMemberId();
		RegisterMembershipRequest req = new RegisterMembershipRequest(1L, "CASH", "REPLACE", false);
		RegisterMembershipResponse res = membershipService.register(memberId, req);

		staffPaymentService.confirmPayment(res.purchase().id());

		ResponseStatusException ex = assertThrows(ResponseStatusException.class,
				() -> staffPaymentService.confirmPayment(res.purchase().id()));
		assertEquals(HttpStatus.CONFLICT, ex.getStatusCode());
	}

	@Test
	@DisplayName("Chống hoàn tiền hai lần: hoàn tiền lần 2 bị ném CONFLICT 409")
	void testDoubleRefundThrowsConflict() {
		long memberId = testMemberId();
		RegisterMembershipRequest req = new RegisterMembershipRequest(1L, "SIMULATED", "REPLACE", false);
		RegisterMembershipResponse res = membershipService.register(memberId, req);

		assertEquals("PAID", res.purchase().status());

		StaffPaymentDto refunded = staffPaymentService.refundPayment(res.purchase().id(), "Khách bận công tác");
		assertEquals("REFUNDED", refunded.status());

		ResponseStatusException ex = assertThrows(ResponseStatusException.class,
				() -> staffPaymentService.refundPayment(res.purchase().id(), "Hoàn tiền trùng"));
		assertEquals(HttpStatus.CONFLICT, ex.getStatusCode());
	}
}

