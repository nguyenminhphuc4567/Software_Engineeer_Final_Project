package com.fitness.fitness_backend.service;

import java.sql.Array;
import java.util.List;

import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fitness.fitness_backend.dto.request.CreateMemberRequest;
import com.fitness.fitness_backend.dto.response.StaffMemberResponse;
import com.fitness.fitness_backend.dto.response.StaffPtResponse;
import com.fitness.fitness_backend.entity.User;
import com.fitness.fitness_backend.exception.ApiException;
import com.fitness.fitness_backend.repository.UserRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class StaffOperationService {

	private final NamedParameterJdbcTemplate jdbc;
	private final UserRepository userRepository;
	private final PasswordEncoder passwordEncoder;

	public List<StaffPtResponse> getPts() {
		String sql = """
			SELECT a.id, a.email, a.phone,
			       CASE
			         WHEN a.status = 'PENDING_VERIFICATION' OR (a.status = 'ACTIVE' AND pt.is_active = false) THEN 'PENDING'
			         WHEN a.status = 'ACTIVE' AND pt.is_active = true THEN 'ACTIVE'
			         ELSE 'INACTIVE'
			       END AS status,
			       pt.full_name, pt.avatar, pt.bio, pt.specialties, pt.gender,
			       pt.price, pt.rating, pt.reviews_count, pt.experience_years
			FROM account a
			JOIN pt_profile pt ON pt.account_id = a.id
			WHERE a.role = 'PT'
			ORDER BY a.id ASC
		""";

		return jdbc.query(sql, (rs, i) -> {
			Array arr = rs.getArray("specialties");
			List<String> specs = arr == null ? List.of() : List.of((String[]) arr.getArray());
			return new StaffPtResponse(
					rs.getLong("id"),
					rs.getString("full_name"),
					rs.getString("email"),
					rs.getString("phone"),
					rs.getString("avatar"),
					rs.getString("bio"),
					specs,
					rs.getString("gender"),
					rs.getBigDecimal("price"),
					rs.getBigDecimal("rating"),
					rs.getInt("reviews_count"),
					rs.getInt("experience_years"),
					rs.getString("status")
			);
		});
	}

	@Transactional
	public void updatePtStatus(Long ptId, String status) {
		User pt = userRepository.findById(ptId)
				.filter(user -> "PT".equals(user.getRole()))
				.orElseThrow(() -> ApiException.notFound("Không tìm thấy PT id: " + ptId));
		String normalized = status == null ? "" : status.trim().toUpperCase(java.util.Locale.ROOT);
		boolean active = "ACTIVE".equals(normalized);
		if (!active && !"INACTIVE".equals(normalized) && !"LOCKED".equals(normalized)) {
			throw ApiException.badRequest("Trạng thái PT phải là ACTIVE hoặc INACTIVE.",
					java.util.Map.of("status", "Chọn ACTIVE để duyệt hoặc INACTIVE để khóa."));
		}
		String accountStatus = active ? "ACTIVE" : "LOCKED";
		pt.setStatus(accountStatus);
		userRepository.save(pt);
		var params = new MapSqlParameterSource().addValue("id", ptId)
				.addValue("active", active).addValue("status", accountStatus);
		jdbc.update("UPDATE pt_profile SET is_active = :active WHERE account_id = :id", params);
		jdbc.update("UPDATE employee_profile SET status = :status WHERE account_id = :id", params);
	}

	public List<StaffMemberResponse> getMembers() {
		String sql = """
			SELECT a.id, a.email, a.phone, a.status, a.created_at,
			       COALESCE(mp.full_name, 'Hội viên FitHub') AS full_name
			FROM account a
			LEFT JOIN member_profile mp ON mp.account_id = a.id
			WHERE a.role = 'MEMBER' AND a.status <> 'DELETED'
			ORDER BY a.id DESC
		""";

		return jdbc.query(sql, (rs, i) -> new StaffMemberResponse(
				rs.getLong("id"),
				rs.getString("full_name"),
				rs.getString("email"),
				rs.getString("phone"),
				rs.getString("status"),
				rs.getString("created_at") != null ? rs.getString("created_at").substring(0, 10) : ""
		));
	}

	@Transactional
	public StaffMemberResponse createMember(CreateMemberRequest req) {
		if (userRepository.findByEmail(req.email().toLowerCase()).isPresent()) {
			throw ApiException.badRequest("Email đã được sử dụng.", java.util.Map.of("email", "Email đã tồn tại"));
		}
		User user = User.builder()
				.email(req.email().toLowerCase())
				.phone(req.phone())
				.passwordHash(passwordEncoder.encode("Password1"))
				.role("MEMBER")
				.status("ACTIVE")
				.build();
		User saved = userRepository.save(user);

		String insertProfileSql = "INSERT INTO member_profile (account_id, full_name) VALUES (:accountId, :fullName)";
		jdbc.update(insertProfileSql, new MapSqlParameterSource()
				.addValue("accountId", saved.getId())
				.addValue("fullName", req.name()));

		return new StaffMemberResponse(saved.getId(), req.name(), saved.getEmail(), saved.getPhone(), saved.getStatus(), java.time.LocalDate.now().toString());
	}

	@Transactional
	public void updateMemberStatus(Long memberId, String status) {
		User member = userRepository.findById(memberId)
				.filter(u -> "MEMBER".equals(u.getRole()) && !"DELETED".equals(u.getStatus()))
				.orElseThrow(() -> ApiException.notFound("Không tìm thấy hội viên id: " + memberId));
		String next = status == null ? "" : status.trim().toUpperCase();
		if (!"ACTIVE".equals(next) && !"LOCKED".equals(next)) {
			throw ApiException.badRequest("Trạng thái chỉ có thể là ACTIVE hoặc LOCKED", java.util.Map.of());
		}
		member.setStatus(next);
		userRepository.save(member);
	}

	@Transactional
	public StaffMemberResponse updateMember(Long memberId, String fullName, String phone) {
		User member = userRepository.findById(memberId)
				.orElseThrow(() -> ApiException.notFound("Không tìm thấy hội viên id: " + memberId));
		if (phone != null && !phone.isBlank()) {
			member.setPhone(phone.trim());
			userRepository.save(member);
		}
		if (fullName != null && !fullName.isBlank()) {
			String updateProfileSql = "UPDATE member_profile SET full_name = :fullName WHERE account_id = :accountId";
			jdbc.update(updateProfileSql, new MapSqlParameterSource()
					.addValue("accountId", memberId)
					.addValue("fullName", fullName.trim()));
		}
		return new StaffMemberResponse(member.getId(), fullName != null ? fullName.trim() : "", member.getEmail(), member.getPhone(), member.getStatus(), "");
	}

}
