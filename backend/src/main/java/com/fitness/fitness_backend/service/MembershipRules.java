package com.fitness.fitness_backend.service;

import java.time.LocalDate;

/**
 * Quy tắc trạng thái và điều kiện đặt lịch của membership (BR-12). Thuần Java, dùng chung cho
 * MembershipService (hiển thị) và BookingService (chặn đặt lịch) để hai nơi không bao giờ lệch nhau.
 */
public final class MembershipRules {

	public static final String ACTIVE = "ACTIVE";

	public static final String EXPIRED = "EXPIRED";

	public static final String CANCELLED = "CANCELLED";

	public static final String PENDING = "PENDING";

	public static final String MSG_NOT_EFFECTIVE = "Gói tập của bạn không còn hiệu lực vào ngày này.";

	public static final String MSG_NOT_STARTED = "Gói tập của bạn chưa bắt đầu có hiệu lực vào ngày này.";

	public static final String MSG_NO_SESSIONS = "Bạn đã hết lượt PT trong gói. Vui lòng mua thêm gói.";

	private MembershipRules() {
	}

	/** Trạng thái hiển thị theo ngày: gói ACTIVE nhưng quá end_date được coi là EXPIRED (kể cả khi DB chưa kịp cập nhật). */
	public static String effectiveStatus(String dbStatus, LocalDate endDate, LocalDate today) {
		if (CANCELLED.equals(dbStatus)) {
			return CANCELLED;
		}
		if (PENDING.equals(dbStatus)) {
			return PENDING;
		}
		if (EXPIRED.equals(dbStatus) || endDate.isBefore(today)) {
			return EXPIRED;
		}
		return ACTIVE;
	}

	/** null nếu đủ điều kiện đặt lịch vào ngày {@code onDate}, ngược lại là lý do (tiếng Việt). */
	public static String ineligibleReason(String dbStatus, LocalDate startDate, LocalDate endDate, int remainingSessions,
			LocalDate onDate) {
		if (PENDING.equals(dbStatus)) {
			return "Gói tập đang ở trạng thái chờ thanh toán tại quầy lễ tân.";
		}
		if (!ACTIVE.equals(dbStatus)) {
			return MSG_NOT_EFFECTIVE;
		}
		if (onDate.isAfter(endDate)) {
			return MSG_NOT_EFFECTIVE;
		}
		if (onDate.isBefore(startDate)) {
			return MSG_NOT_STARTED;
		}
		if (remainingSessions <= 0) {
			return MSG_NO_SESSIONS;
		}
		return null;
	}
}
