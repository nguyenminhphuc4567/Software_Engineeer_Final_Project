package com.fitness.fitness_backend.repository.jdbc;

import java.math.BigDecimal;
import java.sql.Array;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;
import java.util.Optional;

import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

import com.fitness.fitness_backend.dto.response.PlanDto;
import com.fitness.fitness_backend.dto.response.PageResponse;

@Repository
public class PlanJdbcRepository {

	private static final String SELECT = "SELECT id, name, price, duration_days, pt_sessions, benefits, terms, featured FROM membership_plan";

	private final NamedParameterJdbcTemplate jdbc;

	public PlanJdbcRepository(NamedParameterJdbcTemplate jdbc) {
		this.jdbc = jdbc;
	}

	private static PlanDto map(ResultSet rs, int i) throws SQLException {
		Array arr = rs.getArray("benefits");
		List<String> benefits = arr == null ? List.of() : List.of((String[]) arr.getArray());
		return new PlanDto(rs.getLong("id"), rs.getString("name"), rs.getBigDecimal("price"), rs.getInt("duration_days"),
				rs.getInt("pt_sessions"), benefits, rs.getString("terms"), rs.getBoolean("featured"));
	}

	/**
	 * Danh sách gói đang áp dụng, lọc theo thời hạn/giá. Tên cột ORDER BY lấy từ danh sách cố định (orderBy do service
	 * chọn từ whitelist), mọi giá trị người dùng đi qua tham số.
	 */
		public List<PlanDto> findActive(Integer durationDays, BigDecimal minPrice, BigDecimal maxPrice, String orderBy) {
		String sql = SELECT
				+ " WHERE is_active = TRUE"
				+ " AND (CAST(:duration AS INTEGER) IS NULL OR duration_days = CAST(:duration AS INTEGER))"
				+ " AND (CAST(:minPrice AS NUMERIC) IS NULL OR price >= CAST(:minPrice AS NUMERIC))"
				+ " AND (CAST(:maxPrice AS NUMERIC) IS NULL OR price <= CAST(:maxPrice AS NUMERIC))"
				+ " ORDER BY " + orderBy;
		return jdbc.query(sql, new MapSqlParameterSource().addValue("duration", durationDays)
				.addValue("minPrice", minPrice).addValue("maxPrice", maxPrice), PlanJdbcRepository::map);
	}

	public PageResponse<PlanDto> findActivePage(Integer durationDays, BigDecimal minPrice, BigDecimal maxPrice,
			String orderBy, int page, int size) {
		String where = " WHERE is_active = TRUE"
				+ " AND (CAST(:duration AS INTEGER) IS NULL OR duration_days = CAST(:duration AS INTEGER))"
				+ " AND (CAST(:minPrice AS NUMERIC) IS NULL OR price >= CAST(:minPrice AS NUMERIC))"
				+ " AND (CAST(:maxPrice AS NUMERIC) IS NULL OR price <= CAST(:maxPrice AS NUMERIC))";
		MapSqlParameterSource params = new MapSqlParameterSource().addValue("duration", durationDays)
				.addValue("minPrice", minPrice).addValue("maxPrice", maxPrice);
		long total = jdbc.queryForObject("SELECT count(*) FROM membership_plan" + where, params, Long.class);
		List<PlanDto> items = jdbc.query(SELECT + where + " ORDER BY " + orderBy + " LIMIT :limit OFFSET :offset",
				params.addValue("limit", size).addValue("offset", (long) page * size), PlanJdbcRepository::map);
		return PageResponse.of(items, total, page, size);
	}

	public Optional<PlanDto> findActiveById(long id) {
		return jdbc.query(SELECT + " WHERE id = :id AND is_active = TRUE", new MapSqlParameterSource("id", id),
				PlanJdbcRepository::map).stream().findFirst();
	}
}
