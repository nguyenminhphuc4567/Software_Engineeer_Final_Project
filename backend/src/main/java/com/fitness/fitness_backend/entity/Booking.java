package com.fitness.fitness_backend.entity;

import java.time.OffsetDateTime;

import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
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
 * Bảng booking. member_id tham chiếu member_profile(account_id),
 * pt_id tham chiếu pt_profile(account_id). Cả hai id đều là account.id nên map tới {@link User}.
 * schedule_id + pt_id và membership_id + member_id là khóa ngoại kép, PostgreSQL kiểm tra lúc ghi.
 * Cột code do default của DB sinh (BK-YYYYMMDD-NNN), Hibernate không ghi đè.
 */
@Entity
@Table(name = "booking")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
@ToString(onlyExplicitlyIncluded = true)
public class Booking {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	@EqualsAndHashCode.Include
	@ToString.Include
	private Long id;

	@Column(nullable = false, insertable = false, updatable = false, length = 24)
	@ToString.Include
	private String code;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "member_id", nullable = false)
	private User member;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "pt_id", nullable = false)
	private User pt;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "schedule_id", nullable = false)
	private PtSchedule schedule;

	/** member_membership.id. Phải thuộc đúng member (FK kép ở DB). */
	@Column(name = "membership_id", nullable = false)
	private Long membershipId;

	/** timestamptz. Không dùng LocalDateTime để khỏi lệch 7 giờ so với lịch DATE/TIME của PT. */
	@Column(name = "start_at", nullable = false)
	@ToString.Include
	private OffsetDateTime startTime;

	@Column(name = "end_at", nullable = false)
	private OffsetDateTime endTime;

	@Column(length = 500)
	private String note;

	@Column(name = "pt_message", length = 500)
	private String ptMessage;

	@Column(name = "reject_reason", length = 500)
	private String rejectReason;

	@Column(name = "cancel_reason", length = 500)
	private String cancelReason;

	@Column(nullable = false)
	@Builder.Default
	private boolean refunded = false;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false, length = 20)
	@Builder.Default
	@ToString.Include
	private BookingStatus status = BookingStatus.PENDING;

	@Column(name = "created_at", nullable = false, updatable = false)
	@CreationTimestamp
	private OffsetDateTime createdAt;

	@Column(name = "updated_at", nullable = false)
	@UpdateTimestamp
	private OffsetDateTime updatedAt;

	/** Chụp giờ từ slot. pt của booking phải là chủ slot, nếu không FK kép (schedule_id, pt_id) sẽ từ chối. */
	public void applySlot(PtSchedule slot) {
		this.schedule = slot;
		this.pt = slot.getPt();
		this.startTime = slot.startAt();
		this.endTime = slot.endAt();
	}
}
