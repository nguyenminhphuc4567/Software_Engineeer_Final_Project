package com.fitness.fitness_backend.entity;

import java.time.OffsetDateTime;

import org.hibernate.annotations.CreationTimestamp;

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
 * Tài khoản đăng nhập. Bảng vật lý là {@code account} (không có bảng users).
 * {@code member_profile.account_id} và {@code pt_profile.account_id} dùng cùng giá trị id này,
 * nên Booking.member / Booking.pt / PtSchedule.pt trỏ về đây.
 */
@Entity
@Table(name = "account")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
@ToString(onlyExplicitlyIncluded = true)
public class User {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	@EqualsAndHashCode.Include
	@ToString.Include
	private Long id;

	@Column(nullable = false, length = 255)
	@ToString.Include
	private String email;

	@Column(nullable = false, length = 20)
	private String phone;

	@Column(name = "password_hash", nullable = false, length = 255)
	@ToString.Exclude
	private String passwordHash;

	/** MEMBER, PT, STAFF, ADMIN. */
	@Column(nullable = false, length = 20)
	private String role;

	/** PENDING_VERIFICATION, ACTIVE, LOCKED. */
	@Column(nullable = false, length = 20)
	@Builder.Default
	private String status = "ACTIVE";

	@Column(name = "created_at", nullable = false, updatable = false)
	@CreationTimestamp
	private OffsetDateTime createdAt;
}
