package com.fitness.fitness_backend.entity;

import org.hibernate.annotations.Formula;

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
 * Contract tạm cho module Membership (Cặp 1 chưa xong).
 * Map vào bảng thật {@code member_membership} để trừ buổi được ghi xuống DB,
 * không tạo bảng mock riêng. Chỉ đụng các cột module Booking cần:
 * {@code member_id}, {@code remaining_pt_sessions}, và {@code status} (suy ra {@code active}).
 * Các cột còn lại (plan, ngày, total) do Cặp 1 sở hữu, entity này không ghi đè.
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

	/**
	 * Không có cột boolean trên DB. ACTIVE = còn hiệu lực.
	 * Formula chỉ đọc, Hibernate không ghi cột status.
	 */
	@Formula("(CASE WHEN status = 'ACTIVE' THEN true ELSE false END)")
	@Builder.Default
	private boolean active = true;

	@Column(name = "remaining_pt_sessions", nullable = false)
	private int remainingSessions;
}
