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
import lombok.NoArgsConstructor;

@Entity
@Table(name = "feedback_message")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class FeedbackMessage {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(name = "thread_account_id", nullable = false)
	private Long threadAccountId;

	@Column(name = "thread_role", nullable = false, length = 20)
	private String threadRole;

	@Column(name = "sender_account_id", nullable = false)
	private Long senderAccountId;

	@Column(name = "sender_role", nullable = false, length = 20)
	private String senderRole;

	@Column(name = "sender_name", nullable = false, length = 120)
	private String senderName;

	@Column(nullable = false, columnDefinition = "TEXT")
	private String content;

	@Column(name = "is_staff_reply", nullable = false)
	@Builder.Default
	private boolean isStaffReply = false;

	@Column(name = "created_at", nullable = false, updatable = false)
	@CreationTimestamp
	private OffsetDateTime createdAt;
}
