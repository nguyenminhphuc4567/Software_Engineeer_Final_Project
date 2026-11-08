package com.fitness.fitness_backend.repository;

import java.util.List;
import java.util.Optional;

import javax.sql.DataSource;

import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

/**
 * Đọc/ghi pt_profile.is_active. Cùng kiểu JDBC với PtSearchRepository; chạy chung transaction JPA
 * của service gọi nó. Mọi giá trị đều đi qua tham số bind.
 */
@Repository
public class PtStatusRepository {

	private final NamedParameterJdbcTemplate jdbc;

	public PtStatusRepository(DataSource dataSource) {
		this.jdbc = new NamedParameterJdbcTemplate(dataSource);
	}

	/** Empty nếu không có PT với id này. */
	public Optional<Boolean> findActive(long ptId) {
		return query("select is_active from pt_profile where account_id = :id", ptId);
	}

	/** Như findActive nhưng khóa dòng (FOR UPDATE) để hai admin không ghi chồng nhau. */
	public Optional<Boolean> findActiveForUpdate(long ptId) {
		return query("select is_active from pt_profile where account_id = :id for update", ptId);
	}

	public void updateActive(long ptId, boolean active) {
		jdbc.update("update pt_profile set is_active = :active where account_id = :id",
				new MapSqlParameterSource("active", active).addValue("id", ptId));
	}

	private Optional<Boolean> query(String sql, long ptId) {
		List<Boolean> rows = jdbc.query(sql, new MapSqlParameterSource("id", ptId),
				(rs, i) -> rs.getBoolean("is_active"));
		return rows.stream().findFirst();
	}
}
