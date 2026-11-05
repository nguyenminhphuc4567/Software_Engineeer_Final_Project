package com.fitness.fitness_backend.entity;

import java.time.LocalDate;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.time.ZoneId;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.EqualsAndHashCode;
import lombok.NoArgsConstructor;
import lombok.ToString;

/**
 * Một khung giờ làm việc của PT. Khóa duy nhất ở DB: (pt_id, work_date, start_time).
 * Schema không có cột is_available: slot đóng được lưu bằng is_blocked,
 * slot đã có người đặt được suy ra từ booking PENDING/CONFIRMED.
 */
@Entity
@Table(name = "pt_schedule")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
@ToString(onlyExplicitlyIncluded = true)
public class PtSchedule {

	public static final ZoneId GYM_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	@EqualsAndHashCode.Include
	@ToString.Include
	private Long id;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "pt_id", nullable = false)
	private User pt;

	@Column(name = "work_date", nullable = false)
	@ToString.Include
	private LocalDate workDate;

	@Column(name = "start_time", nullable = false)
	@ToString.Include
	private LocalTime startTime;

	@Column(name = "end_time", nullable = false)
	private LocalTime endTime;

	/** true = PT đóng slot. Cột vật lý: is_blocked. */
	@Column(name = "is_blocked", nullable = false)
	private boolean blocked;

	public boolean isAvailable() {
		return !blocked;
	}

	public void setAvailable(boolean available) {
		this.blocked = !available;
	}

	/** Giờ tường của phòng gym, gắn múi giờ VN trước khi ghi vào booking.start_at (timestamptz). */
	public OffsetDateTime startAt() {
		return startTime.atDate(workDate).atZone(GYM_ZONE).toOffsetDateTime();
	}

	public OffsetDateTime endAt() {
		return endTime.atDate(workDate).atZone(GYM_ZONE).toOffsetDateTime();
	}
}
