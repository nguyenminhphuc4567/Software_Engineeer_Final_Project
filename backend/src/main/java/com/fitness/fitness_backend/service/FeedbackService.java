package com.fitness.fitness_backend.service;

import java.sql.Timestamp;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Map;

import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fitness.fitness_backend.dto.response.FeedbackThreadSummaryDto;
import com.fitness.fitness_backend.entity.FeedbackMessage;
import com.fitness.fitness_backend.entity.User;
import com.fitness.fitness_backend.exception.ApiException;
import com.fitness.fitness_backend.repository.FeedbackMessageRepository;
import com.fitness.fitness_backend.repository.UserRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class FeedbackService {

	private final FeedbackMessageRepository feedbackRepo;
	private final UserRepository userRepository;
	private final NamedParameterJdbcTemplate jdbc;

	public List<FeedbackMessage> getMessagesForCurrentUser(Long accountId) {
		return feedbackRepo.findByThreadAccountIdOrderByCreatedAtAsc(accountId);
	}

	@Transactional
	public FeedbackMessage sendUserMessage(Long accountId, String role, String content) {
		if (content == null || content.isBlank()) {
			throw ApiException.badRequest("Nội dung phản ánh không được để trống.", Map.of());
		}
		String senderName = resolveSenderName(accountId, role);
		FeedbackMessage msg = FeedbackMessage.builder()
				.threadAccountId(accountId)
				.threadRole(role.toUpperCase())
				.senderAccountId(accountId)
				.senderRole(role.toUpperCase())
				.senderName(senderName)
				.content(content.trim())
				.isStaffReply(false)
				.build();
		return feedbackRepo.save(msg);
	}

	public List<FeedbackThreadSummaryDto> getThreadsByRole(String targetRole) {
		String sql = """
				SELECT
				    a.id AS account_id,
				    COALESCE(m.full_name, p.full_name, a.email) AS name,
				    a.email,
				    a.phone,
				    a.role,
				    latest.content AS last_message,
				    latest.created_at AS last_message_at,
				    cnt.total_count AS message_count
				FROM account a
				LEFT JOIN member_profile m ON m.account_id = a.id
				LEFT JOIN pt_profile p     ON p.account_id = a.id
				JOIN (
				    SELECT DISTINCT ON (thread_account_id)
				        thread_account_id, content, created_at
				    FROM feedback_message
				    WHERE thread_role = :targetRole
				    ORDER BY thread_account_id, created_at DESC
				) latest ON latest.thread_account_id = a.id
				JOIN (
				    SELECT thread_account_id, COUNT(*) AS total_count
				    FROM feedback_message
				    WHERE thread_role = :targetRole
				    GROUP BY thread_account_id
				) cnt ON cnt.thread_account_id = a.id
				ORDER BY latest.created_at DESC
				""";

		return jdbc.query(sql, Map.of("targetRole", targetRole.toUpperCase()), (rs, i) -> {
			Timestamp ts = rs.getTimestamp("last_message_at");
			OffsetDateTime odt = ts != null ? ts.toInstant().atOffset(ZoneOffset.UTC) : OffsetDateTime.now();
			return new FeedbackThreadSummaryDto(
					rs.getLong("account_id"),
					rs.getString("name"),
					rs.getString("email"),
					rs.getString("phone"),
					rs.getString("role"),
					rs.getString("last_message"),
					odt,
					rs.getInt("message_count")
			);
		});
	}

	public List<FeedbackMessage> getThreadMessages(Long threadAccountId) {
		return feedbackRepo.findByThreadAccountIdOrderByCreatedAtAsc(threadAccountId);
	}

	@Transactional
	public FeedbackMessage sendStaffReply(Long threadAccountId, Long staffAccountId, String staffRole, String content) {
		if (content == null || content.isBlank()) {
			throw ApiException.badRequest("Nội dung phản hồi không được để trống.", Map.of());
		}
		User targetUser = userRepository.findById(threadAccountId)
				.orElseThrow(() -> ApiException.notFound("Không tìm thấy tài khoản người gửi id: " + threadAccountId));

		String staffName = resolveSenderName(staffAccountId, staffRole);
		FeedbackMessage msg = FeedbackMessage.builder()
				.threadAccountId(threadAccountId)
				.threadRole(targetUser.getRole().toUpperCase())
				.senderAccountId(staffAccountId)
				.senderRole(staffRole.toUpperCase())
				.senderName(staffName)
				.content(content.trim())
				.isStaffReply(true)
				.build();
		return feedbackRepo.save(msg);
	}

	private String resolveSenderName(Long accountId, String role) {
		if ("MEMBER".equalsIgnoreCase(role)) {
			return jdbc.query("SELECT full_name FROM member_profile WHERE account_id = :id",
					Map.of("id", accountId),
					rs -> rs.next() ? rs.getString("full_name") : "Hội viên");
		} else if ("PT".equalsIgnoreCase(role)) {
			return jdbc.query("SELECT full_name FROM pt_profile WHERE account_id = :id",
					Map.of("id", accountId),
					rs -> rs.next() ? rs.getString("full_name") : "Huấn luyện viên");
		} else if ("STAFF".equalsIgnoreCase(role) || "ADMIN".equalsIgnoreCase(role)) {
			return jdbc.query("SELECT full_name FROM staff_profile WHERE account_id = :id",
					Map.of("id", accountId),
					rs -> rs.next() ? rs.getString("full_name") : ("ADMIN".equalsIgnoreCase(role) ? "Quản trị viên" : "Nhân viên FitHub"));
		}
		return "Người dùng FitHub";
	}
}
