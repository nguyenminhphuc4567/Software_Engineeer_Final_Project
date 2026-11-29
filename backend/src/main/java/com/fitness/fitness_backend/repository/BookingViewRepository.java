package com.fitness.fitness_backend.repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import javax.sql.DataSource;

import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

import com.fitness.fitness_backend.dto.response.BookingDetailsDto;

@Repository
public class BookingViewRepository {
	private final NamedParameterJdbcTemplate jdbc;

	public BookingViewRepository(DataSource dataSource) {
		this.jdbc = new NamedParameterJdbcTemplate(dataSource);
	}

	public List<BookingDetailsDto> findForMember(long memberId) {
		return find("b.member_id = :accountId", memberId);
	}

	public List<BookingDetailsDto> findForPt(long ptId) {
		return find("b.pt_id = :accountId", ptId);
	}

	public List<BookingDetailsDto> findAll() {
		return jdbc.query(SELECT + " order by b.start_at desc", (rs, i) -> map(rs));
	}

	public Optional<BookingDetailsDto> findById(long bookingId) {
		return jdbc.query(SELECT + " where b.id = :bookingId", new MapSqlParameterSource("bookingId", bookingId),
				(rs, i) -> map(rs)).stream().findFirst();
	}

	private List<BookingDetailsDto> find(String ownerCondition, long accountId) {
		return jdbc.query(SELECT + " where " + ownerCondition + " order by b.start_at desc",
				new MapSqlParameterSource("accountId", accountId), (rs, i) -> map(rs));
	}

	private static final String SELECT = """
			select b.id, b.code, b.member_id, coalesce(m.full_name, ma.email) as member_name,
			       b.pt_id, p.full_name as pt_name, p.avatar as pt_avatar, b.schedule_id, b.membership_id,
			       (b.start_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date as work_date,
			       to_char(b.start_at AT TIME ZONE 'Asia/Ho_Chi_Minh', 'HH24:MI') as start_time_text,
			       to_char(b.end_at AT TIME ZONE 'Asia/Ho_Chi_Minh', 'HH24:MI') as end_time_text,
			       b.note, b.pt_message, b.reject_reason,
			       b.status, b.refunded
			from booking b
			join account ma on ma.id = b.member_id
			left join member_profile m on m.account_id = b.member_id
			join pt_profile p on p.account_id = b.pt_id
			""";

	private static BookingDetailsDto map(java.sql.ResultSet rs) throws java.sql.SQLException {
		LocalDate workDate = rs.getObject("work_date", LocalDate.class);
		return new BookingDetailsDto(rs.getLong("id"), rs.getString("code"), rs.getLong("member_id"),
				rs.getString("member_name"), rs.getLong("pt_id"), rs.getString("pt_name"), rs.getString("pt_avatar"),
				rs.getLong("schedule_id"), rs.getLong("membership_id"), workDate.toString(),
				rs.getString("start_time_text"), rs.getString("end_time_text"), rs.getString("note"),
				rs.getString("pt_message"), rs.getString("reject_reason"), rs.getString("status"), rs.getBoolean("refunded"));
	}
}
