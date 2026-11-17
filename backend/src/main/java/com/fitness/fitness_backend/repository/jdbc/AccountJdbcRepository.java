package com.fitness.fitness_backend.repository.jdbc;

import java.math.BigDecimal;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

import com.fitness.fitness_backend.dto.response.UserDto;

/** Truy vấn tài khoản/hồ sơ. Toàn bộ giá trị đi qua tham số có tên, không nối chuỗi SQL. */
@Repository
public class AccountJdbcRepository {

	public record AccountRow(long id, String email, String phone, String passwordHash, String role, String status) {
	}

	private final NamedParameterJdbcTemplate jdbc;

	public AccountJdbcRepository(NamedParameterJdbcTemplate jdbc) {
		this.jdbc = jdbc;
	}

	private static AccountRow mapAccount(ResultSet rs, int i) throws SQLException {
		return new AccountRow(rs.getLong("id"), rs.getString("email"), rs.getString("phone"), rs.getString("password_hash"),
				rs.getString("role"), rs.getString("status"));
	}

	public Optional<AccountRow> findByEmail(String email) {
		return jdbc.query("SELECT id, email, phone, password_hash, role, status FROM account WHERE email = :v",
				new MapSqlParameterSource("v", email), AccountJdbcRepository::mapAccount).stream().findFirst();
	}

	public Optional<AccountRow> findByPhone(String phone) {
		return jdbc.query("SELECT id, email, phone, password_hash, role, status FROM account WHERE phone = :v",
				new MapSqlParameterSource("v", phone), AccountJdbcRepository::mapAccount).stream().findFirst();
	}

	public Optional<AccountRow> findById(long id) {
		return jdbc.query("SELECT id, email, phone, password_hash, role, status FROM account WHERE id = :v",
				new MapSqlParameterSource("v", id), AccountJdbcRepository::mapAccount).stream().findFirst();
	}

	public boolean existsByEmail(String email) {
		return Boolean.TRUE.equals(jdbc.queryForObject("SELECT EXISTS (SELECT 1 FROM account WHERE email = :v)",
				new MapSqlParameterSource("v", email), Boolean.class));
	}

	public boolean existsByPhone(String phone) {
		return Boolean.TRUE.equals(jdbc.queryForObject("SELECT EXISTS (SELECT 1 FROM account WHERE phone = :v)",
				new MapSqlParameterSource("v", phone), Boolean.class));
	}

	public List<String> findPermissionsByAccountId(long accountId) {
		return jdbc.query("SELECT permission_code FROM staff_permission WHERE account_id = :id",
				new MapSqlParameterSource("id", accountId), (rs, i) -> rs.getString("permission_code"));
	}

	public long insertAccount(String email, String phone, String passwordHash, String role) {
		Long id = jdbc.queryForObject(
				"INSERT INTO account (email, phone, password_hash, role, status) VALUES (:email, :phone, :hash, :role, 'ACTIVE') RETURNING id",
				new MapSqlParameterSource().addValue("email", email).addValue("phone", phone).addValue("hash", passwordHash)
						.addValue("role", role),
				Long.class);
		if (id == null) {
			throw new IllegalStateException("Không tạo được tài khoản.");
		}
		return id;
	}

	public void insertMemberProfile(long accountId, String fullName) {
		jdbc.update("INSERT INTO member_profile (account_id, full_name) VALUES (:id, :name)",
				new MapSqlParameterSource().addValue("id", accountId).addValue("name", fullName));
	}

	public Optional<UserDto> findProfile(long accountId) {
		return jdbc.query("""
				SELECT a.id, a.email, a.phone, a.role, a.status,
				       COALESCE(m.full_name, p.full_name, s.full_name) AS full_name,
				       COALESCE(m.avatar, p.avatar)       AS avatar,
				       m.dob, m.height_cm, m.weight_kg
				  FROM account a
				  LEFT JOIN member_profile m ON m.account_id = a.id
				  LEFT JOIN pt_profile p     ON p.account_id = a.id
			LEFT JOIN staff_profile s  ON s.account_id = a.id
				 WHERE a.id = :id
				""", new MapSqlParameterSource("id", accountId), (rs, i) -> {
			java.sql.Date dob = rs.getDate("dob");
			BigDecimal h = rs.getBigDecimal("height_cm");
			BigDecimal w = rs.getBigDecimal("weight_kg");
			LocalDate dobDate = dob == null ? null : dob.toLocalDate();
			return new UserDto(rs.getLong("id"), rs.getString("email"), rs.getString("phone"), rs.getString("role"),
					rs.getString("status"), rs.getString("full_name"), rs.getString("avatar"), dobDate, h, w);
		}).stream().findFirst();
	}

	/** @return số dòng được cập nhật (0 nếu tài khoản không có hồ sơ hội viên). */
	public int updateMemberProfile(long accountId, String fullName, String avatar, LocalDate dob, BigDecimal heightCm,
			BigDecimal weightKg) {
		return jdbc.update("""
				UPDATE member_profile
				   SET full_name = :name, avatar = :avatar, dob = :dob, height_cm = :h, weight_kg = :w
				 WHERE account_id = :id
				""", new MapSqlParameterSource().addValue("id", accountId).addValue("name", fullName)
				.addValue("avatar", avatar).addValue("dob", dob).addValue("h", heightCm).addValue("w", weightKg));
	}
}
