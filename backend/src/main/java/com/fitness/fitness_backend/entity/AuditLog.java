package com.fitness.fitness_backend.entity;

import java.time.OffsetDateTime;

import org.hibernate.annotations.ColumnTransformer;
import org.hibernate.annotations.Immutable;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.ToString;

/**
 * Map vào bảng audit_log đã tạo ở V1 (không tạo bảng mới).
 * Chỉ ghi thêm, không sửa/xóa nên dùng @Immutable và không có setter.
 * Trigger fn_audit_membership cũng ghi vào bảng này, nên entity này còn dùng để đọc các dòng đó.
 */
@Entity
@Immutable
@Table(name = "audit_log")
@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@ToString(onlyExplicitlyIncluded = true)
public class AuditLog {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	@ToString.Include
	private Long id;

	/** account.id của người thao tác (cột actor_id, FK tới account, null nếu không xác định). */
	@Column(name = "actor_id")
	@ToString.Include
	private Long actorId;

	/** Tên bảng. Cột vật lý: entity. */
	@Column(name = "entity", nullable = false, length = 50)
	@ToString.Include
	private String entityName;

	/** Cột entity_id là VARCHAR(64). */
	@Column(name = "entity_id", nullable = false, length = 64)
	@ToString.Include
	private String entityId;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false, length = 50)
	@ToString.Include
	private AuditAction action;

	/** JSON dạng chuỗi, cột jsonb. Ghi qua ép kiểu ?::jsonb, không phụ thuộc JSON FormatMapper của Hibernate. */
	@Column(name = "old_value", columnDefinition = "jsonb")
	@ColumnTransformer(write = "?::jsonb")
	private String oldValue;

	@Column(name = "new_value", columnDefinition = "jsonb")
	@ColumnTransformer(write = "?::jsonb")
	private String newValue;

	/** Cột vật lý: at. Do default now() của DB điền. */
	@Column(name = "at", nullable = false, insertable = false, updatable = false)
	private OffsetDateTime createdAt;
}
