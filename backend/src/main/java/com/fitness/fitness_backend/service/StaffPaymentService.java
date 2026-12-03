package com.fitness.fitness_backend.service;

import java.time.Clock;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.fitness.fitness_backend.dto.response.PlanDto;
import com.fitness.fitness_backend.dto.response.StaffPaymentDto;
import com.fitness.fitness_backend.entity.AuditAction;
import com.fitness.fitness_backend.exception.ApiException;
import com.fitness.fitness_backend.repository.jdbc.AccountJdbcRepository;
import com.fitness.fitness_backend.repository.jdbc.AccountJdbcRepository.AccountRow;
import com.fitness.fitness_backend.repository.jdbc.MembershipJdbcRepository;
import com.fitness.fitness_backend.repository.jdbc.MembershipJdbcRepository.InvoiceRow;
import com.fitness.fitness_backend.repository.jdbc.MembershipJdbcRepository.Row;
import com.fitness.fitness_backend.repository.jdbc.PlanJdbcRepository;
import com.fitness.fitness_backend.security.AuthPrincipal;
import com.fitness.fitness_backend.security.CurrentUser;
import com.fitness.fitness_backend.service.payment.PaymentGateway;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class StaffPaymentService {

	private final MembershipJdbcRepository memberships;
	private final PlanJdbcRepository plans;
	private final AuditService auditService;
	private final PaymentGateway paymentGateway;
	private final Clock clock;
	private final AccountJdbcRepository accounts;
	private final PasswordEncoder passwordEncoder;

	@Transactional(readOnly = true)
	public List<StaffPaymentDto> listPayments(String status) {
		return memberships.findAllStaffInvoices(status).stream()
				.map(r -> new StaffPaymentDto(
						r.id(),
						String.format("PAY-%06d", r.id()),
						r.membershipId(),
						r.memberId(),
						r.memberName(),
						r.memberPhone(),
						r.planName(),
						r.amount(),
						r.method(),
						r.status(),
						r.createdDate(),
						r.paidDate()
				))
				.toList();
	}

	@Transactional
	public StaffPaymentDto confirmPaymentWithPassword(long invoiceId, String password) {
		if (password == null || password.isBlank()) {
			throw ApiException.badRequest("Vui lòng nhập mật khẩu xác nhận của nhân viên.",
					Map.of("password", "Mật khẩu không được để trống."));
		}

		AuthPrincipal current = CurrentUser.require();
		AccountRow staffAccount = accounts.findById(current.accountId())
				.orElseThrow(() -> ApiException.unauthorized("Tài khoản nhân viên không hợp lệ."));

		if (!passwordEncoder.matches(password, staffAccount.passwordHash())) {
			throw ApiException.badRequest("Mật khẩu xác nhận không chính xác. Hóa đơn vẫn giữ trạng thái chờ thu.",
					Map.of("password", "Mật khẩu không chính xác."));
		}

		return confirmPayment(invoiceId);
	}

	@Transactional
	public StaffPaymentDto confirmPayment(long invoiceId) {
		InvoiceRow invoice = memberships.findInvoiceForUpdate(invoiceId)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy hóa đơn " + invoiceId));

		if (!"PENDING".equalsIgnoreCase(invoice.status())) {
			throw new ResponseStatusException(HttpStatus.CONFLICT,
					"Hóa đơn #" + invoiceId + " không ở trạng thái PENDING (hiện tại: " + invoice.status() + ")");
		}

		Row mm = memberships.findMembershipForUpdate(invoice.membershipId())
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy gói tập của hóa đơn"));

		PlanDto plan = plans.findActiveById(mm.planId())
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy gói tập"));

		LocalDate today = LocalDate.now(clock);

		if ("PENDING".equalsIgnoreCase(mm.status())) {
			LocalDate endDate = today.plus(plan.durationDays(), ChronoUnit.DAYS);
			memberships.activateMembership(mm.id(), today, endDate);
		} else if ("ACTIVE".equalsIgnoreCase(mm.status())) {
			LocalDate newEnd = mm.endDate().isBefore(today) ? today.plus(plan.durationDays(), ChronoUnit.DAYS)
					: mm.endDate().plus(plan.durationDays(), ChronoUnit.DAYS);
			memberships.extend(mm.id(), plan.id(), newEnd, plan.ptSessions());
		}

		memberships.updateInvoiceStatus(invoiceId, "PAID", true);

		String actor = "system";
		try {
			actor = CurrentUser.require().email();
		} catch (Exception ignored) {
		}

		auditService.logChange("payment_invoice", invoiceId, AuditAction.UPDATE,
				Map.of("status", "PENDING", "confirmed_by", actor),
				Map.of("status", "PAID", "paid_at", today.toString(), "confirmed_by", actor));

		return getStaffPayment(invoiceId);
	}

	@Transactional
	public StaffPaymentDto refundPayment(long invoiceId, String reason) {
		InvoiceRow invoice = memberships.findInvoiceForUpdate(invoiceId)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy hóa đơn " + invoiceId));

		if ("REFUNDED".equalsIgnoreCase(invoice.status())) {
			throw new ResponseStatusException(HttpStatus.CONFLICT, "Hóa đơn này đã được hoàn tiền trước đó.");
		}
		if (!"PAID".equalsIgnoreCase(invoice.status())) {
			throw new ResponseStatusException(HttpStatus.CONFLICT,
					"Chỉ có thể hoàn tiền cho hóa đơn đã thanh toán (PAID). Trạng thái hiện tại: " + invoice.status());
		}

		memberships.findMembershipForUpdate(invoice.membershipId())
				.ifPresent(m -> memberships.cancel(m.id()));

		paymentGateway.refund(invoiceId, invoice.amount(), reason);

		memberships.updateInvoiceStatus(invoiceId, "REFUNDED", false);

		auditService.logChange("payment_invoice", invoiceId, AuditAction.UPDATE,
				Map.of("status", "PAID"),
				Map.of("status", "REFUNDED", "reason", reason != null ? reason : "Staff refund"));

		return getStaffPayment(invoiceId);
	}

	private StaffPaymentDto getStaffPayment(long invoiceId) {
		return memberships.findAllStaffInvoices(null).stream()
				.filter(r -> r.id() == invoiceId)
				.findFirst()
				.map(r -> new StaffPaymentDto(
						r.id(),
						String.format("PAY-%06d", r.id()),
						r.membershipId(),
						r.memberId(),
						r.memberName(),
						r.memberPhone(),
						r.planName(),
						r.amount(),
						r.method(),
						r.status(),
						r.createdDate(),
						r.paidDate()
				))
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy hóa đơn vừa cập nhật"));
	}
}
