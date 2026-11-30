package com.fitness.fitness_backend.service;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fitness.fitness_backend.dto.request.SaveEmployeeRequest;
import com.fitness.fitness_backend.dto.request.SavePayrollRequest;
import com.fitness.fitness_backend.dto.response.EmployeeResponse;
import com.fitness.fitness_backend.dto.response.PayrollResponse;
import com.fitness.fitness_backend.entity.EmployeeProfile;
import com.fitness.fitness_backend.entity.PayrollRecord;
import com.fitness.fitness_backend.exception.ApiException;
import com.fitness.fitness_backend.repository.EmployeeProfileRepository;
import com.fitness.fitness_backend.repository.PayrollRecordRepository;
import com.fitness.fitness_backend.validation.Validators;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class AdminEmployeeService {

	private final EmployeeProfileRepository employeeRepository;
	private final PayrollRecordRepository payrollRepository;
	private final NamedParameterJdbcTemplate jdbc;

	public List<EmployeeResponse> getEmployees() {
		String sql = """
			SELECT a.id, a.email, a.phone, a.role, a.status AS account_status,
			       COALESCE(sp.full_name, pt.full_name, a.email) AS name,
			       COALESCE(ep.position, CASE WHEN a.role = 'PT' THEN 'Huấn luyện viên' ELSE 'Nhân viên' END) AS position,
			       COALESCE(ep.employment_type, CASE WHEN a.role = 'PT' THEN 'TRAINER' ELSE 'FULL_TIME' END) AS employment_type,
			       COALESCE(ep.base_salary, CASE WHEN a.role = 'PT' THEN 5000000 ELSE 9000000 END) AS base_salary,
			       COALESCE(ep.hourly_rate, 40000) AS hourly_rate,
			       COALESCE(ep.show_rate, 180000) AS show_rate,
			       COALESCE(ep.status, a.status) AS employee_status
			FROM account a
			LEFT JOIN staff_profile sp ON sp.account_id = a.id
			LEFT JOIN pt_profile pt ON pt.account_id = a.id
			LEFT JOIN employee_profile ep ON ep.account_id = a.id
			WHERE a.role IN ('STAFF', 'PT')
			ORDER BY a.id ASC
		""";

		return jdbc.query(sql, (rs, i) -> new EmployeeResponse(
				"EMP-" + rs.getLong("id"),
				rs.getLong("id"),
				rs.getString("name"),
				rs.getString("email"),
				rs.getString("phone"),
				rs.getString("role"),
				rs.getString("employment_type"),
				rs.getString("position"),
				rs.getBigDecimal("base_salary"),
				rs.getBigDecimal("hourly_rate"),
				rs.getBigDecimal("show_rate"),
				rs.getString("employee_status")
		));
	}

	@Transactional
	public EmployeeResponse saveEmployee(SaveEmployeeRequest req) {
		if (req == null || req.accountId() == null) {
			throw ApiException.badRequest("Cần tạo tài khoản nhân viên trước khi lưu hồ sơ.",
					Map.of("accountId", "Hãy tạo tài khoản Staff hoặc PT trước."));
		}
		Long accountId = req.accountId();
		if (req.email() != null) {
			String email = Validators.normalizeEmail(req.email());
			String emailError = Validators.checkEmail(email);
			if (emailError != null) {
				throw ApiException.badRequest("Email chưa hợp lệ.", Map.of("email", emailError));
			}
			Boolean emailUsedByAnotherAccount = jdbc.queryForObject(
					"SELECT EXISTS (SELECT 1 FROM account WHERE email = :email AND id <> :id)",
					new org.springframework.jdbc.core.namedparam.MapSqlParameterSource()
							.addValue("email", email).addValue("id", accountId), Boolean.class);
			if (Boolean.TRUE.equals(emailUsedByAnotherAccount)) {
				throw ApiException.conflict("Email này đã được tài khoản khác sử dụng.");
			}
			int updated = jdbc.update(
					"UPDATE account SET email = :email WHERE id = :id AND role IN ('STAFF', 'PT')",
					new org.springframework.jdbc.core.namedparam.MapSqlParameterSource()
							.addValue("email", email).addValue("id", accountId));
			if (updated == 0) {
				throw ApiException.notFound("Không tìm thấy tài khoản nhân viên hoặc huấn luyện viên.");
			}
		}
		if (req.name() != null && !req.name().isBlank()) {
			jdbc.update("UPDATE pt_profile SET full_name = :name WHERE account_id = :id",
					new org.springframework.jdbc.core.namedparam.MapSqlParameterSource("name", req.name().trim()).addValue("id", accountId));
			jdbc.update("UPDATE staff_profile SET full_name = :name WHERE account_id = :id",
					new org.springframework.jdbc.core.namedparam.MapSqlParameterSource("name", req.name().trim()).addValue("id", accountId));
		}
		if (req.phone() != null && !req.phone().isBlank()) {
			jdbc.update("UPDATE account SET phone = :phone WHERE id = :id",
					new org.springframework.jdbc.core.namedparam.MapSqlParameterSource("phone", req.phone().trim()).addValue("id", accountId));
		}

		EmployeeProfile ep = employeeRepository.findByAccountId(accountId)
				.orElseGet(() -> EmployeeProfile.builder().accountId(accountId).employeeType(req.employeeType()).build());

		if (req.position() != null) ep.setPosition(req.position());
		if (req.employmentType() != null) ep.setEmploymentType(req.employmentType());
		if (req.baseSalary() != null) ep.setBaseSalary(req.baseSalary());
		if (req.hourlyRate() != null) ep.setHourlyRate(req.hourlyRate());
		if (req.showRate() != null) ep.setShowRate(req.showRate());
		if (req.status() != null) ep.setStatus(req.status());
		employeeRepository.save(ep);

		return getEmployees().stream().filter(e -> e.accountId().equals(accountId)).findFirst().orElse(null);
	}

	public List<PayrollResponse> getPayroll(String month) {
		return payrollRepository.findByMonth(month).stream().map(p -> new PayrollResponse(
				p.getId(),
				p.getAccountId(),
				p.getMonth(),
				p.getHoursWorked(),
				p.getShowsTaught(),
				p.getBaseSalary(),
				p.getBonus(),
				p.getDeductions(),
				p.getNetSalary(),
				p.getStatus(),
				p.getNote()
		)).toList();
	}

	@Transactional
	public PayrollResponse savePayroll(SavePayrollRequest req) {
		PayrollRecord pr = payrollRepository.findByAccountIdAndMonth(req.accountId(), req.month())
				.orElseGet(() -> PayrollRecord.builder()
						.accountId(req.accountId())
						.month(req.month())
						.build());

		if (req.hoursWorked() != null) pr.setHoursWorked(req.hoursWorked());
		if (req.showsTaught() != null) pr.setShowsTaught(req.showsTaught());
		if (req.baseSalary() != null) pr.setBaseSalary(req.baseSalary());
		if (req.bonus() != null) pr.setBonus(req.bonus());
		if (req.deductions() != null) pr.setDeductions(req.deductions());
		if (req.netSalary() != null) pr.setNetSalary(req.netSalary());
		if (req.status() != null) pr.setStatus(req.status());
		if (req.note() != null) pr.setNote(req.note());

		PayrollRecord saved = payrollRepository.save(pr);
		return new PayrollResponse(
				saved.getId(), saved.getAccountId(), saved.getMonth(),
				saved.getHoursWorked(), saved.getShowsTaught(), saved.getBaseSalary(),
				saved.getBonus(), saved.getDeductions(), saved.getNetSalary(),
				saved.getStatus(), saved.getNote()
		);
	}
}
