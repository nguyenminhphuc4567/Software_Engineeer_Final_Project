package com.fitness.fitness_backend.service;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fitness.fitness_backend.dto.request.RegisterPtRequest;
import com.fitness.fitness_backend.dto.response.PtApplicationResponse;
import com.fitness.fitness_backend.entity.AuditAction;
import com.fitness.fitness_backend.entity.EmployeeProfile;
import com.fitness.fitness_backend.entity.User;
import com.fitness.fitness_backend.exception.ApiException;
import com.fitness.fitness_backend.repository.EmployeeProfileRepository;
import com.fitness.fitness_backend.repository.UserRepository;
import com.fitness.fitness_backend.validation.Validators;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class PtRegistrationService {

	private final UserRepository users;
	private final EmployeeProfileRepository employees;
	private final PasswordEncoder passwordEncoder;
	private final JdbcTemplate jdbc;
	private final AuditService auditService;

	@Transactional
	public PtApplicationResponse register(RegisterPtRequest req) {
		if (req == null) throw ApiException.badRequest("Thiếu dữ liệu đăng ký.", Map.of());
		String name = Validators.normalizeName(req.fullName());
		String email = Validators.normalizeEmail(req.email());
		String phone = Validators.normalizePhone(req.phone());
		Validators.Errors errors = new Validators.Errors()
				.add("fullName", Validators.checkFullName(name))
				.add("email", Validators.checkEmail(email))
				.add("phone", Validators.checkPhone(phone))
				.add("password", Validators.checkPassword(req.password()));
		String gender = req.gender() == null || req.gender().isBlank() ? "OTHER" : req.gender().trim().toUpperCase();
		if (!List.of("MALE", "FEMALE", "OTHER").contains(gender)) errors.add("gender", "Vui lòng chọn giới tính hợp lệ.");
		if (req.experienceYears() != null && (req.experienceYears() < 0 || req.experienceYears() > 60)) {
			errors.add("experienceYears", "Số năm kinh nghiệm từ 0 đến 60.");
		}
		if (req.bio() != null && req.bio().length() > 2000) errors.add("bio", "Giới thiệu tối đa 2000 ký tự.");
		if (!errors.isEmpty()) throw ApiException.badRequest("Thông tin đăng ký PT chưa hợp lệ.", errors.asMap());

		Validators.Errors duplicate = new Validators.Errors();
		if (users.existsByEmail(email)) duplicate.add("email", "Email này đã được đăng ký.");
		if (users.existsByPhone(phone)) duplicate.add("phone", "Số điện thoại này đã được đăng ký.");
		if (!duplicate.isEmpty()) throw new ApiException(HttpStatus.CONFLICT, "Tài khoản đã tồn tại.", duplicate.asMap());

		List<String> specialties = req.specialties() == null ? List.of() : req.specialties().stream()
				.filter(s -> s != null && !s.isBlank()).map(String::trim).distinct().limit(10).toList();
		if (specialties.stream().anyMatch(s -> s.length() > 80)) {
			throw ApiException.badRequest("Chuyên môn tối đa 80 ký tự mỗi mục.", Map.of("specialties", "Mục chuyên môn quá dài."));
		}

		User account = users.save(User.builder()
				.email(email).phone(phone).passwordHash(passwordEncoder.encode(req.password()))
				.role("PT").status("PENDING_VERIFICATION").build());
		String sql = """
				INSERT INTO pt_profile (account_id, full_name, bio, specialties, gender, price, rating, reviews_count, experience_years, is_active)
				VALUES (?, ?, ?, ?, ?, ?, 0, 0, ?, false)
				""";
		jdbc.update(con -> {
			var ps = con.prepareStatement(sql);
			ps.setLong(1, account.getId());
			ps.setString(2, name);
			ps.setString(3, req.bio() == null ? null : req.bio().trim());
			ps.setArray(4, con.createArrayOf("text", specialties.toArray(String[]::new)));
			ps.setString(5, gender);
			ps.setBigDecimal(6, BigDecimal.valueOf(250000));
			ps.setInt(7, req.experienceYears() == null ? 0 : req.experienceYears());
			return ps;
		});
		employees.save(EmployeeProfile.builder().accountId(account.getId()).employeeType("PT")
				.employmentType("TRAINER").position("Huấn luyện viên cá nhân")
				.baseSalary(BigDecimal.valueOf(5000000)).hourlyRate(BigDecimal.ZERO)
				.showRate(BigDecimal.valueOf(180000)).status("PENDING_REVIEW").build());
		auditService.logChange("pt_profile", account.getId(), AuditAction.CREATE, Map.of(),
				Map.of("role", "PT", "email", email, "name", name, "status", "PENDING_VERIFICATION"));
		return new PtApplicationResponse("PENDING_VERIFICATION", "Đã gửi hồ sơ. Tài khoản sẽ đăng nhập được sau khi Admin duyệt.");
	}
}
