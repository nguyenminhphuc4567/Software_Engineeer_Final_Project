package com.fitness.fitness_backend.service;

import java.time.Clock;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fitness.fitness_backend.dto.request.RegisterMembershipRequest;
import com.fitness.fitness_backend.dto.response.MembershipDto;
import com.fitness.fitness_backend.dto.response.PlanDto;
import com.fitness.fitness_backend.dto.response.PurchaseDto;
import com.fitness.fitness_backend.dto.response.RegisterMembershipResponse;
import com.fitness.fitness_backend.exception.ApiException;
import com.fitness.fitness_backend.repository.jdbc.MembershipJdbcRepository;
import com.fitness.fitness_backend.repository.jdbc.MembershipJdbcRepository.InvoiceRow;
import com.fitness.fitness_backend.repository.jdbc.MembershipJdbcRepository.Row;
import com.fitness.fitness_backend.repository.jdbc.PlanJdbcRepository;
import com.fitness.fitness_backend.service.payment.PaymentGateway;
import com.fitness.fitness_backend.validation.Validators;

@Service
public class MembershipService {

	private static final Set<String> METHODS = Set.of("CASH", "TRANSFER", "SIMULATED");

	private final MembershipJdbcRepository memberships;

	private final PlanJdbcRepository plans;

	private final Clock clock;
	private final PaymentGateway paymentGateway;

	public MembershipService(MembershipJdbcRepository memberships, PlanJdbcRepository plans, Clock clock,
			PaymentGateway paymentGateway) {
		this.memberships = memberships;
		this.plans = plans;
		this.clock = clock;
		this.paymentGateway = paymentGateway;
	}

	/** Gói hiện tại (ACTIVE) hoặc gói gần nhất để hiển thị Hết hạn/Đã hủy. Rỗng nếu chưa từng đăng ký. */
	@Transactional(readOnly = true)
	public Optional<MembershipDto> current(long memberId) {
		LocalDate today = LocalDate.now(clock);
		return memberships.findCurrentOrLatest(memberId).map(row -> toDto(row, today));
	}

	@Transactional(readOnly = true)
	public List<PurchaseDto> purchases(long memberId) {
		return memberships.findInvoicesByMember(memberId).stream().map(MembershipService::toPurchase).toList();
	}

	/**
	 * UC-05: đăng ký gói. Toàn bộ trong một transaction: khóa hội viên, hết hạn gói cũ, tạo/gia hạn membership và hóa đơn.
	 * Hai request đồng thời của cùng hội viên được xếp hàng nhờ khóa dòng member_profile.
	 */
	@Transactional
	public RegisterMembershipResponse register(long memberId, RegisterMembershipRequest req) {
		if (req == null) {
			throw ApiException.badRequest("Thiếu dữ liệu đăng ký gói.", Map.of());
		}
		Validators.Errors errors = new Validators.Errors();
		if (req.planId() == null || req.planId() <= 0) {
			errors.add("planId", "Vui lòng chọn gói tập.");
		}
		String method = req.paymentMethod() == null ? null : req.paymentMethod().trim().toUpperCase(java.util.Locale.ROOT);
		if (method == null || !METHODS.contains(method)) {
			errors.add("paymentMethod", "Vui lòng chọn phương thức thanh toán hợp lệ.");
		}
		String modeText = req.mode() == null || req.mode().isBlank() ? "REPLACE" : req.mode().trim().toUpperCase(java.util.Locale.ROOT);
		if (!modeText.equals("REPLACE") && !modeText.equals("EXTEND")) {
			errors.add("mode", "Chế độ đăng ký chỉ nhận EXTEND hoặc REPLACE.");
		}
		if (!errors.isEmpty()) {
			throw ApiException.badRequest("Thông tin đăng ký gói chưa hợp lệ.", errors.asMap());
		}

		if (!memberships.lockMember(memberId)) {
			throw ApiException.forbidden("Chỉ hội viên mới đăng ký được gói tập.");
		}
		memberships.setActor(memberId);
		LocalDate today = LocalDate.now(clock);
		memberships.expireOutdated(memberId, today);

		PlanDto plan = plans.findActiveById(req.planId())
				.orElseThrow(() -> ApiException.notFound("Không tìm thấy gói tập hoặc gói đã ngừng áp dụng."));

		Optional<Row> active = memberships.findActiveForUpdate(memberId);
		boolean extend = active.isPresent() && modeText.equals("EXTEND");
		boolean simulateFailure = Boolean.TRUE.equals(req.simulateFailure());
		long membershipId;
		long invoiceId;

		if ("SIMULATED".equals(method)) {
			var payRes = paymentGateway.charge(memberId, plan.id(), plan.price(), method, simulateFailure);
			if (!payRes.success()) {
				long failedMm = memberships.insert(memberId, plan.id(), today, today, 0, "CANCELLED");
				memberships.insertInvoice(failedMm, plan.id(), plan.price(), method, "FAILED", false);
				throw ApiException.badRequest(payRes.errorMessage(), Map.of("payment", payRes.errorMessage()));
			}

		if (extend) {
			Row cur = active.get();
			memberships.extend(cur.id(), plan.id(), cur.endDate().plus(plan.durationDays(), ChronoUnit.DAYS), plan.ptSessions());
			membershipId = cur.id();
		}
		else {
			active.ifPresent(cur -> memberships.cancel(cur.id()));
			membershipId = memberships.insert(memberId, plan.id(), today, today.plus(plan.durationDays(), ChronoUnit.DAYS),
					plan.ptSessions(), "ACTIVE");
		}
		invoiceId = memberships.insertInvoice(membershipId, plan.id(), plan.price(), method, "PAID", true);
		}
		else {
			if (extend) {
				membershipId = active.get().id();
			}
			else {
				active.ifPresent(cur -> memberships.cancel(cur.id()));
				membershipId = memberships.insert(memberId, plan.id(), today, today.plus(plan.durationDays(), ChronoUnit.DAYS),
						plan.ptSessions(), "PENDING");
			}
			invoiceId = memberships.insertInvoice(membershipId, plan.id(), plan.price(), method, "PENDING", false);
		}

		Row saved = memberships.findById(membershipId).orElseThrow();
		InvoiceRow invoice = memberships.findInvoice(invoiceId).orElseThrow();
		return new RegisterMembershipResponse(toDto(saved, today), toPurchase(invoice), extend);
	}

	static MembershipDto toDto(Row r, LocalDate today) {
		String status = MembershipRules.effectiveStatus(r.status(), r.endDate(), today);
		String reason = MembershipRules.ineligibleReason(r.status(), r.startDate(), r.endDate(), r.remainingSessions(), today);
		long days = Math.max(0, ChronoUnit.DAYS.between(today, r.endDate()));
		return new MembershipDto(r.id(), r.planId(), r.planName(), status, r.startDate(), r.endDate(), r.totalSessions(),
				r.remainingSessions(), days, reason == null, reason);
	}

	static PurchaseDto toPurchase(InvoiceRow i) {
		String st = i.status() != null && !i.status().isBlank() ? i.status() : (i.paid() ? "PAID" : "PENDING");
		return new PurchaseDto(i.id(), String.format("PAY-%06d", i.id()), i.membershipId(), i.itemName(), i.amount(),
				i.method(), st, i.paidAt());
	}
}
