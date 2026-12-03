package com.fitness.fitness_backend.service;

import java.util.Map;

import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fitness.fitness_backend.exception.ApiException;

import lombok.RequiredArgsConstructor;

/**
 * Admin xóa hội viên.
 * - Chưa phát sinh gói tập / booking: xóa hẳn tài khoản (member_profile, feedback xóa theo CASCADE).
 * - Đã phát sinh giao dịch: CSDL chặn xóa cứng booking, membership, hóa đơn (mục 13.4.3), nên
 *   tài khoản chuyển sang DELETED: hủy gói đang hoạt động và lịch PT chưa diễn ra, giải phóng
 *   email/số điện thoại, ẩn khỏi danh sách và chặn đăng nhập. Lịch sử giao dịch vẫn được giữ.
 */
@Service
@RequiredArgsConstructor
public class AdminMemberService {

	private final NamedParameterJdbcTemplate jdbc;

	@Transactional
	public Map<String, Object> deleteMember(Long memberId, Long adminId) {
		MapSqlParameterSource id = new MapSqlParameterSource("id", memberId);

		var rows = jdbc.queryForList(
				"SELECT role, status FROM account WHERE id = :id FOR UPDATE", id);
		if (rows.isEmpty() || !"MEMBER".equals(rows.get(0).get("role"))
				|| "DELETED".equals(rows.get(0).get("status"))) {
			throw ApiException.notFound("Không tìm thấy hội viên id: " + memberId);
		}

		Integer memberships = jdbc.queryForObject(
				"SELECT COUNT(*) FROM member_membership WHERE member_id = :id", id, Integer.class);
		Integer bookings = jdbc.queryForObject(
				"SELECT COUNT(*) FROM booking WHERE member_id = :id", id, Integer.class);
		boolean hasHistory = (memberships != null && memberships > 0) || (bookings != null && bookings > 0);

		if (!hasHistory) {
			jdbc.update("DELETE FROM account WHERE id = :id", id);
			return Map.of("id", memberId, "mode", "HARD",
					"message", "Đã xóa hội viên khỏi hệ thống.");
		}

		// Ghi người thao tác cho trigger audit của member_membership
		jdbc.queryForObject("SELECT set_config('app.actor_id', :actor, true)",
				new MapSqlParameterSource("actor", String.valueOf(adminId)), String.class);

		jdbc.update("""
				UPDATE booking
				SET status = 'CANCELLED',
				    cancel_reason = 'Tài khoản hội viên đã bị Admin xóa',
				    updated_at = now()
				WHERE member_id = :id AND status IN ('PENDING', 'CONFIRMED')
				""", id);

		jdbc.update("""
				UPDATE member_membership SET status = 'CANCELLED'
				WHERE member_id = :id AND status = 'ACTIVE'
				""", id);

		jdbc.update("""
				UPDATE account
				SET status = 'DELETED',
				    email = 'deleted-' || id || '@deleted.fithub.local',
				    phone = 'DEL' || id
				WHERE id = :id
				""", id);

		return Map.of("id", memberId, "mode", "SOFT",
				"message", "Đã xóa hội viên. Lịch sử giao dịch được giữ lại để đối soát.");
	}
}
