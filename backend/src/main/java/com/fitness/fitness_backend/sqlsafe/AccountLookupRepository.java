package com.fitness.fitness_backend.sqlsafe;

import java.util.List;
import java.util.Optional;

import javax.sql.DataSource;

import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

/**
 * Ví dụ tra cứu đăng nhập (Email hoặc SĐT) AN TOÀN trước SQL injection.
 * Giá trị người dùng nhập chỉ đi qua tham số bind :identifier, không bao giờ nối vào chuỗi SQL.
 */
@Repository
public class AccountLookupRepository {

	private final NamedParameterJdbcTemplate jdbc;

	public AccountLookupRepository(DataSource dataSource) {
		this.jdbc = new NamedParameterJdbcTemplate(dataSource);
	}

	public Optional<Long> findIdByEmailOrPhone(String identifier) {
		List<Long> ids = jdbc.query(
				"select id from account where email = lower(:identifier) or phone = :identifier",
				new MapSqlParameterSource("identifier", identifier),
				(rs, i) -> rs.getLong("id"));
		return ids.stream().findFirst();
	}
}
