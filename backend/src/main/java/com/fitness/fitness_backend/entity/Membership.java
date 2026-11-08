package com.fitness.fitness_backend.entity;

import java.time.LocalDate;

import org.hibernate.annotations.Formula;

import com.fitness.fitness_backend.service.MembershipRules;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.EqualsAndHashCode;
import lombok.NoArgsConstructor;
import lombok.ToString;

/**
 * Map vào bảng thật {@code member_membership}. Module Booking ghi {@code remaining_pt_sessions};
 * việc tạo/gia hạn/đổi gói do MembershipService (JDBC) thực hiện. Các cột status/start_date/end_date ở đây chỉ ĐỌC
 * ({@code insertable = false, updatable = false}) để BookingService kiểm tra hiệu lực theo ngày của buổi tập.
 */
@Entity
@Table(name = "member_membership")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
@ToString(onlyExplicitlyIncluded = true)
public class Membership {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	@EqualsAndHashCode.Include
	@ToString.Include
	private Long id;

	@Column(name = "member_id", nullable = false, updatable = false)
	@ToString.Include
	private Long memberId;

	/** ACTIVE, EXPIRED, CANCELLED. Chỉ đọc. */
	@Column(name = "status", insertable = false, updatable = false)
	private String status;

	@Column(name = "start_date", insertable = false, updatable = false)
	private LocalDate startDate;

	@Column(name = "end_date", insertable = false, updatable = false)
	private LocalDate endDate;

	/**
	 * Không có cột boolean trên DB. ACTIVE = status ACTIVE (chưa xét ngày, xem {@link #ineligibleReasonOn(LocalDate)}).
	 * Formula chỉ đọc, Hibernate không ghi cột status.
	 */
	@Formula("(CASE WHEN status = 'ACTIVE' THEN true ELSE false END)")
	@Builder.Default
	private boolean active = true;

	@Column(name = "remaining_pt_sessions", nullable = false)
	private int remainingSessions;

	/** null nếu đủ điều kiện đặt lịch vào ngày {@code onDate} (gói ACTIVE, trong hạn, còn lượt), ngược lại là lý do. */
	public String ineligibleReasonOn(LocalDate onDate) {
		if (status == null || startDate == null || endDate == null) {
			return active ? null : MembershipRules.MSG_NOT_EFFECTIVE;
		}
		return MembershipRules.ineligibleReason(status, startDate, endDate, remainingSessions, onDate);
	}
}
