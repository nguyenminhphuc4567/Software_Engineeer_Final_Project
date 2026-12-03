package com.fitness.fitness_backend.sqlsafe;

import java.sql.Array;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

import javax.sql.DataSource;

import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;
import com.fitness.fitness_backend.dto.response.PageResponse;


/**
 * Tìm kiếm PT bằng SQL động nhưng AN TOÀN trước SQL injection:
 *  1. Mọi giá trị người dùng (từ khóa, chuyên môn, giá, phân trang) đi qua THAM SỐ BIND (:name),
 *     driver gửi tách khỏi câu lệnh nên không thể thay đổi cú pháp SQL.
 *  2. Phần SQL ghép động chỉ là các mảnh chuỗi HẰNG do code tự viết (điều kiện WHERE có/không),
 *     không chứa bất kỳ ký tự nào từ người dùng.
 *  3. ORDER BY lấy từ enum whitelist PtSort (vì tên cột không bind được).
 *  4. Ký tự đặc biệt của LIKE (% _ \) được thoát bằng LikeEscaper.
 */
@Repository
public class PtSearchRepository {

	private static final String SELECT = """
			select p.account_id, p.full_name, p.avatar, p.bio, p.specialties, p.gender,
			       p.price, p.rating, p.reviews_count, p.experience_years
			from pt_profile p
			where p.is_active = true
			""";

	private final NamedParameterJdbcTemplate jdbc;

	public PtSearchRepository(DataSource dataSource) {
		this.jdbc = new NamedParameterJdbcTemplate(dataSource);
	}

	public List<PtSummary> search(PtSearchCriteria c) {
		return searchPage(c).items();
	}

	public PageResponse<PtSummary> searchPage(PtSearchCriteria c) {
		MapSqlParameterSource params = new MapSqlParameterSource();
		StringBuilder where = filters(c, params);
		Long total = jdbc.queryForObject("select count(*) from pt_profile p where p.is_active = true" + where,
				params, Long.class);
		StringBuilder sql = new StringBuilder(SELECT).append(where);

		// Cột ORDER BY chỉ đến từ enum whitelist; hướng sắp xếp là boolean -> hằng "asc"/"desc"
		sql.append(" order by ").append(c.sort().column()).append(c.ascending() ? " asc" : " desc")
				.append(", p.account_id asc");
		sql.append(" limit :limit offset :offset");
		params.addValue("limit", c.size());
		params.addValue("offset", (long) c.page() * c.size());

		List<PtSummary> items = jdbc.query(sql.toString(), params, (rs, i) -> new PtSummary(
				rs.getLong("account_id"),
				rs.getString("full_name"),
				rs.getString("avatar"),
				rs.getString("bio"),
				toList(rs.getArray("specialties")),
				rs.getString("gender"),
				rs.getBigDecimal("price"),
				rs.getBigDecimal("rating"),
				rs.getInt("reviews_count"),
				rs.getInt("experience_years")));
		return PageResponse.of(items, total == null ? 0 : total, c.page(), c.size());
	}

	private static StringBuilder filters(PtSearchCriteria c, MapSqlParameterSource params) {
		StringBuilder where = new StringBuilder();
		if (c.keyword() != null) {
			where.append(" and (p.full_name ilike :pattern escape '\\' or p.bio ilike :pattern escape '\\')");
			params.addValue("pattern", LikeEscaper.contains(c.keyword()));
		}
		if (c.specialty() != null) {
			where.append(" and exists (select 1 from unnest(p.specialties) s where lower(s) = lower(:specialty))");
			params.addValue("specialty", c.specialty());
		}
		if (c.minPrice() != null) { where.append(" and p.price >= :minPrice"); params.addValue("minPrice", c.minPrice()); }
		if (c.maxPrice() != null) { where.append(" and p.price <= :maxPrice"); params.addValue("maxPrice", c.maxPrice()); }
		return where;
	}

	private static List<String> toList(Array array) throws SQLException {
		if (array == null) {
			return new ArrayList<>();
		}
		return new ArrayList<>(Arrays.asList((String[]) array.getArray()));
	}
}
