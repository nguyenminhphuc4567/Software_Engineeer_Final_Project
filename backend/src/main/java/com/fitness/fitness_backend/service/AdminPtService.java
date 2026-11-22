package com.fitness.fitness_backend.service;

import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Arrays;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.fitness.fitness_backend.dto.request.CreatePtRequest;
import com.fitness.fitness_backend.dto.response.CreatePtResponse;
import com.fitness.fitness_backend.dto.response.PendingPtResponse;
import com.fitness.fitness_backend.dto.response.PtReviewResponse;
import com.fitness.fitness_backend.dto.response.PtStatusResponse;
import com.fitness.fitness_backend.entity.AuditAction;
import com.fitness.fitness_backend.entity.EmployeeProfile;
import com.fitness.fitness_backend.entity.User;
import com.fitness.fitness_backend.exception.ApiException;
import com.fitness.fitness_backend.repository.EmployeeProfileRepository;
import com.fitness.fitness_backend.repository.PtStatusRepository;
import com.fitness.fitness_backend.repository.UserRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class AdminPtService {

	private static final String ENTITY_NAME = "pt_profile";

	private final PtStatusRepository ptStatusRepository;
	private final AuditService auditService;
	private final UserRepository userRepository;
	private final PasswordEncoder passwordEncoder;
	private final EmployeeProfileRepository employeeRepository;
	private final NamedParameterJdbcTemplate jdbc;

	/** Đặt trạng thái tường minh (idempotent): bấm đúp không làm đảo ngược ngoài ý muốn. */
	@Transactional
	public PtStatusResponse updateStatus(Long ptId, boolean active) {
		boolean current = ptStatusRepository.findActiveForUpdate(ptId)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy PT " + ptId));

		if (current == active) {
			return new PtStatusResponse(ptId, active, false);
		}

		ptStatusRepository.updateActive(ptId, active);
		userRepository.findById(ptId).ifPresent(u -> {
			u.setStatus(active ? "ACTIVE" : "LOCKED");
			userRepository.save(u);
		});
		auditService.logChange(ENTITY_NAME, ptId, AuditAction.UPDATE, snapshot(current), snapshot(active));

		return new PtStatusResponse(ptId, active, true);
	}

	/** Tạo mới tài khoản đăng nhập và hồ sơ HLV (PT). */
	@Transactional
	public CreatePtResponse createPt(CreatePtRequest req) {
		String email = req.email().trim().toLowerCase();
		String phone = req.phone().trim();

		if (userRepository.existsByEmail(email)) {
			throw ApiException.badRequest("Email này đã được sử dụng trong hệ thống", Map.of("email", "Email đã tồn tại"));
		}
		if (userRepository.existsByPhone(phone)) {
			throw ApiException.badRequest("Số điện thoại này đã được sử dụng trong hệ thống", Map.of("phone", "Số điện thoại đã tồn tại"));
		}

		// 1. Tạo tài khoản đăng nhập trong bảng account (role PT)
		User account = User.builder()
				.email(email)
				.phone(phone)
				.passwordHash(passwordEncoder.encode(req.password()))
				.role("PT")
				.status("ACTIVE")
				.build();
		User saved = userRepository.save(account);

		// 2. Tạo hồ sơ PT trong bảng pt_profile
		List<String> specs = (req.specialties() != null && !req.specialties().isEmpty())
				? req.specialties()
				: List.of("Gym", "Fitness");
		String avatar = (req.avatar() != null && !req.avatar().isBlank())
				? req.avatar()
				: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&h=300&fit=crop";
		String bio = (req.bio() != null && !req.bio().isBlank())
				? req.bio()
				: "Huấn luyện viên cá nhân FitHub chuyên nghiệp.";
		String gender = (req.gender() != null && !req.gender().isBlank()) ? req.gender().toUpperCase() : "MALE";
		BigDecimal price = (req.price() != null && req.price().compareTo(BigDecimal.ZERO) > 0)
				? req.price()
				: BigDecimal.valueOf(250000);
		int exp = (req.experienceYears() != null && req.experienceYears() >= 0) ? req.experienceYears() : 2;

		String ptSql = """
				INSERT INTO pt_profile (account_id, full_name, avatar, bio, specialties, gender, price, rating, reviews_count, experience_years, is_active)
				VALUES (?, ?, ?, ?, ?, ?, ?, 5.0, 0, ?, true)
				""";
		jdbc.getJdbcTemplate().update(con -> {
			java.sql.PreparedStatement ps = con.prepareStatement(ptSql);
			ps.setLong(1, saved.getId());
			ps.setString(2, req.name().trim());
			ps.setString(3, avatar);
			ps.setString(4, bio);
			ps.setArray(5, con.createArrayOf("text", specs.toArray(new String[0])));
			ps.setString(6, gender);
			ps.setBigDecimal(7, price);
			ps.setInt(8, exp);
			return ps;
		});

		// 3. Tạo hồ sơ nhân sự & chính sách lương trong bảng employee_profile
		BigDecimal baseSalary = req.baseSalary() != null ? req.baseSalary() : BigDecimal.valueOf(5000000);
		BigDecimal showRate = req.showRate() != null ? req.showRate() : BigDecimal.valueOf(180000);

		EmployeeProfile ep = EmployeeProfile.builder()
				.accountId(saved.getId())
				.employeeType("PT")
				.employmentType("TRAINER")
				.position("Huấn luyện viên cá nhân")
				.baseSalary(baseSalary)
				.hourlyRate(BigDecimal.ZERO)
				.showRate(showRate)
				.status("ACTIVE")
				.build();
		employeeRepository.save(ep);

		// 4. Ghi audit log
		auditService.logChange(ENTITY_NAME, saved.getId(), AuditAction.CREATE, Map.of(), Map.of(
				"role", "PT",
				"email", saved.getEmail(),
				"name", req.name()
		));

		return new CreatePtResponse(
				saved.getId(),
				req.name(),
				saved.getEmail(),
				saved.getPhone(),
				"PT",
				"ACTIVE",
				specs,
				price,
				baseSalary,
				showRate
		);
	}

	@Transactional(readOnly = true)
	public List<PendingPtResponse> pendingRegistrations() {
		return jdbc.getJdbcTemplate().query("""
				SELECT a.id, p.full_name, a.email, a.phone, p.specialties, p.bio, p.gender,
				       p.experience_years, a.created_at
				  FROM account a JOIN pt_profile p ON p.account_id = a.id
				 WHERE a.role = 'PT' AND a.status = 'PENDING_VERIFICATION'
				 ORDER BY a.created_at ASC
				""", (rs, rowNum) -> {
			java.sql.Array sqlArray = rs.getArray("specialties");
			List<String> specialties = sqlArray == null ? List.of()
					: Arrays.stream((Object[]) sqlArray.getArray()).map(Object::toString).toList();
			return new PendingPtResponse(rs.getLong("id"), rs.getString("full_name"), rs.getString("email"),
					rs.getString("phone"), specialties, rs.getString("bio"), rs.getString("gender"),
					rs.getInt("experience_years"), rs.getObject("created_at", java.time.OffsetDateTime.class));
		});
	}

	@Transactional
	public PtReviewResponse reviewRegistration(Long accountId, boolean approved) {
		User account = userRepository.findById(accountId)
				.filter(user -> "PT".equals(user.getRole()))
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy hồ sơ PT."));
		if (!"PENDING_VERIFICATION".equals(account.getStatus())) {
			throw ApiException.badRequest("Hồ sơ này đã được xử lý.", Map.of());
		}
		String nextStatus = approved ? "ACTIVE" : "LOCKED";
		account.setStatus(nextStatus);
		userRepository.save(account);
		jdbc.update("UPDATE pt_profile SET is_active = :active WHERE account_id = :id",
				new org.springframework.jdbc.core.namedparam.MapSqlParameterSource()
						.addValue("active", approved).addValue("id", accountId));
		jdbc.update("UPDATE employee_profile SET status = :status WHERE account_id = :id",
				new org.springframework.jdbc.core.namedparam.MapSqlParameterSource()
						.addValue("status", nextStatus).addValue("id", accountId));
		String review = approved ? "APPROVED" : "REJECTED";
		auditService.logChange(ENTITY_NAME, accountId, AuditAction.UPDATE,
				Map.of("status", "PENDING_VERIFICATION"), Map.of("status", nextStatus, "review", review));
		return new PtReviewResponse(accountId, nextStatus,
				approved ? "Đã duyệt hồ sơ PT. Tài khoản có thể đăng nhập." : "Đã từ chối hồ sơ PT.");
	}

	private Map<String, Object> snapshot(boolean active) {
		Map<String, Object> m = new LinkedHashMap<>();
		m.put("is_active", active);
		return m;
	}
}
