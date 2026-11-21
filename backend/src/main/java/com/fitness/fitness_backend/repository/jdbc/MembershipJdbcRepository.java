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

/** Truy vấn member_membership và payment_invoice. */
@Repository
public class MembershipJdbcRepository {

	public record Row(long id, long memberId, long planId, String planName, LocalDate startDate, LocalDate endDate,
			int totalSessions, int remainingSessions, String status) {
	}

	public record InvoiceRow(long id, long membershipId, String itemName, BigDecimal amount, String method,
			String status, LocalDate paidAt, boolean paid) {
	}

	private static final String SELECT = """
			SELECT mm.id, mm.member_id, mm.plan_id, p.name AS plan_name, mm.start_date, mm.end_date,
			       mm.total_pt_sessions, mm.remaining_pt_sessions, mm.status
			  FROM member_membership mm
			  JOIN membership_plan p ON p.id = mm.plan_id
			""";

	private final NamedParameterJdbcTemplate jdbc;

	public MembershipJdbcRepository(NamedParameterJdbcTemplate jdbc) {
		this.jdbc = jdbc;
	}

	private static Row map(ResultSet rs, int i) throws SQLException {
		return new Row(rs.getLong("id"), rs.getLong("member_id"), rs.getLong("plan_id"), rs.getString("plan_name"),
				rs.getObject("start_date", LocalDate.class), rs.getObject("end_date", LocalDate.class),
				rs.getInt("total_pt_sessions"), rs.getInt("remaining_pt_sessions"), rs.getString("status"));
	}

	/** Ghi người thao tác cho trigger audit (chỉ có hiệu lực trong transaction hiện tại). */
	public void setActor(long accountId) {
		jdbc.queryForObject("SELECT set_config('app.actor_id', :id, true)",
				new MapSqlParameterSource("id", Long.toString(accountId)), String.class);
	}

	/** Khóa dòng hồ sơ hội viên để hai lần đăng ký đồng thời của cùng một người xếp hàng nối tiếp nhau. */
	public boolean lockMember(long memberId) {
		return !jdbc.queryForList("SELECT account_id FROM member_profile WHERE account_id = :id FOR UPDATE",
				new MapSqlParameterSource("id", memberId), Long.class).isEmpty();
	}

	/** Chuyển các gói ACTIVE đã quá hạn sang EXPIRED (cần làm trước khi tạo gói ACTIVE mới do unique index). */
	public int expireOutdated(long memberId, LocalDate today) {
		return jdbc.update("""
				UPDATE member_membership SET status = 'EXPIRED'
				 WHERE member_id = :id AND status = 'ACTIVE' AND end_date < :today
				""", new MapSqlParameterSource().addValue("id", memberId).addValue("today", today));
	}

	public Optional<Row> findActiveForUpdate(long memberId) {
		return jdbc.query(SELECT + " WHERE mm.member_id = :id AND mm.status = 'ACTIVE' FOR UPDATE OF mm",
				new MapSqlParameterSource("id", memberId), MembershipJdbcRepository::map).stream().findFirst();
	}

	/** Gói ACTIVE nếu có, nếu không thì gói gần nhất (để giao diện hiển thị Hết hạn/Đã hủy). */
	public Optional<Row> findCurrentOrLatest(long memberId) {
		return jdbc.query(SELECT + """
				 WHERE mm.member_id = :id
				 ORDER BY (mm.status = 'ACTIVE') DESC, mm.id DESC
				 LIMIT 1
				""", new MapSqlParameterSource("id", memberId), MembershipJdbcRepository::map).stream().findFirst();
	}

	public Optional<Row> findById(long id) {
		return jdbc.query(SELECT + " WHERE mm.id = :id", new MapSqlParameterSource("id", id), MembershipJdbcRepository::map)
				.stream().findFirst();
	}

	public long insert(long memberId, long planId, LocalDate start, LocalDate end, int sessions, String status) {
		Long id = jdbc.queryForObject("""
				INSERT INTO member_membership
				       (member_id, plan_id, start_date, end_date, total_pt_sessions, remaining_pt_sessions, status)
				VALUES (:member, :plan, :start, :end, :sessions, :sessions, :status)
				RETURNING id
				""", new MapSqlParameterSource().addValue("member", memberId).addValue("plan", planId)
				.addValue("start", start).addValue("end", end).addValue("sessions", sessions).addValue("status", status), Long.class);
		if (id == null) {
			throw new IllegalStateException("Không tạo được membership.");
		}
		return id;
	}

	public long insert(long memberId, long planId, LocalDate start, LocalDate end, int sessions) {
		return insert(memberId, planId, start, end, sessions, "ACTIVE");
	}

	/** Gia hạn cộng dồn: thêm thời hạn và số buổi vào gói đang ACTIVE, đổi sang gói vừa mua. */
	public void extend(long membershipId, long planId, LocalDate newEnd, int addSessions) {
		jdbc.update("""
				UPDATE member_membership
				   SET plan_id = :plan, end_date = :end,
				       total_pt_sessions = total_pt_sessions + :add,
				       remaining_pt_sessions = remaining_pt_sessions + :add
				 WHERE id = :id AND status = 'ACTIVE'
				""", new MapSqlParameterSource().addValue("id", membershipId).addValue("plan", planId)
				.addValue("end", newEnd).addValue("add", addSessions));
	}

	public void cancel(long membershipId) {
		jdbc.update("UPDATE member_membership SET status = 'CANCELLED' WHERE id = :id AND status = 'ACTIVE'",
				new MapSqlParameterSource("id", membershipId));
	}

	public long insertInvoice(long membershipId, long planId, BigDecimal amount, String method, String status, boolean isPaid) {
		Long id = jdbc.queryForObject("""
				INSERT INTO payment_invoice (membership_id, plan_id, amount, method, status, paid_at, created_at)
				VALUES (:m, :plan, :amount, :method, :status, CASE WHEN :paid THEN now() ELSE NULL END, now())
				RETURNING id
				""", new MapSqlParameterSource().addValue("m", membershipId).addValue("plan", planId).addValue("amount", amount)
				.addValue("method", method).addValue("status", status).addValue("paid", isPaid), Long.class);
		if (id == null) {
			throw new IllegalStateException("Không tạo được hóa đơn.");
		}
		return id;
	}

	public long insertInvoice(long membershipId, long planId, BigDecimal amount, String method) {
		return insertInvoice(membershipId, planId, amount, method, "PAID", true);
	}

	public Optional<InvoiceRow> findInvoice(long invoiceId) {
		return jdbc.query(INVOICE_SELECT + " WHERE i.id = :id", new MapSqlParameterSource("id", invoiceId),
				MembershipJdbcRepository::mapInvoice).stream().findFirst();
	}

	public List<InvoiceRow> findInvoicesByMember(long memberId) {
		return jdbc.query(INVOICE_SELECT + " WHERE mm.member_id = :id ORDER BY i.id DESC",
				new MapSqlParameterSource("id", memberId), MembershipJdbcRepository::mapInvoice);
	}

	private static final String INVOICE_SELECT = """
			SELECT i.id, i.membership_id, p.name AS item_name, i.amount, i.method, i.status,
			       (i.paid_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS paid_date, (i.paid_at IS NOT NULL) AS paid
			  FROM payment_invoice i
			  JOIN member_membership mm ON mm.id = i.membership_id
			  JOIN membership_plan p    ON p.id = i.plan_id
			""";

	private static InvoiceRow mapInvoice(ResultSet rs, int i) throws SQLException {
		String status = rs.getString("status");
		if (status == null || status.isBlank()) {
			status = rs.getBoolean("paid") ? "PAID" : "PENDING";
		}
		return new InvoiceRow(rs.getLong("id"), rs.getLong("membership_id"), rs.getString("item_name"),
				rs.getBigDecimal("amount"), rs.getString("method"), status, rs.getObject("paid_date", LocalDate.class),
				rs.getBoolean("paid"));
	}

	public Optional<InvoiceRow> findInvoiceForUpdate(long invoiceId) {
		return jdbc.query(INVOICE_SELECT + " WHERE i.id = :id FOR UPDATE OF i",
				new MapSqlParameterSource("id", invoiceId), MembershipJdbcRepository::mapInvoice).stream().findFirst();
	}

	public Optional<Row> findMembershipForUpdate(long membershipId) {
		return jdbc.query(SELECT + " WHERE mm.id = :id FOR UPDATE OF mm",
				new MapSqlParameterSource("id", membershipId), MembershipJdbcRepository::map).stream().findFirst();
	}

	public int updateInvoiceStatus(long invoiceId, String status, boolean setPaidAt) {
		return jdbc.update("""
				UPDATE payment_invoice
				   SET status = :status,
				       paid_at = CASE WHEN :setPaidAt THEN now() ELSE paid_at END
				 WHERE id = :id
				""", new MapSqlParameterSource().addValue("id", invoiceId).addValue("status", status).addValue("setPaidAt", setPaidAt));
	}

	public int activateMembership(long membershipId, LocalDate start, LocalDate end) {
		return jdbc.update("""
				UPDATE member_membership
				   SET status = 'ACTIVE', start_date = :start, end_date = :end
				 WHERE id = :id
				""", new MapSqlParameterSource().addValue("id", membershipId).addValue("start", start).addValue("end", end));
	}

	public record StaffInvoiceRow(long id, long membershipId, long memberId, String memberName, String memberPhone,
			String planName, BigDecimal amount, String method, String status, LocalDate createdDate, LocalDate paidDate) {
	}

	public List<StaffInvoiceRow> findAllStaffInvoices(String statusFilter) {
		String sql = """
				SELECT i.id, i.membership_id, mm.member_id,
				       COALESCE(mp.full_name, a.email) AS member_name,
				       COALESCE(a.phone, '') AS member_phone,
				       p.name AS plan_name, i.amount, i.method, i.status,
				       (i.created_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS created_date,
				       (i.paid_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS paid_date
				  FROM payment_invoice i
				  JOIN member_membership mm ON mm.id = i.membership_id
				  JOIN membership_plan p    ON p.id = i.plan_id
				  JOIN account a            ON a.id = mm.member_id
				  LEFT JOIN member_profile mp ON mp.account_id = a.id
				 WHERE (CAST(:status AS varchar) IS NULL OR i.status = CAST(:status AS varchar))
				 ORDER BY i.id DESC
				""";
		return jdbc.query(sql, new MapSqlParameterSource("status", (statusFilter == null || statusFilter.isBlank() || "ALL".equalsIgnoreCase(statusFilter)) ? null : statusFilter),
				(rs, rowNum) -> new StaffInvoiceRow(
						rs.getLong("id"),
						rs.getLong("membership_id"),
						rs.getLong("member_id"),
						rs.getString("member_name"),
						rs.getString("member_phone"),
						rs.getString("plan_name"),
						rs.getBigDecimal("amount"),
						rs.getString("method"),
						rs.getString("status"),
						rs.getObject("created_date", LocalDate.class),
						rs.getObject("paid_date", LocalDate.class)
				));
	}
}
