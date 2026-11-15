package com.fitness.fitness_backend.entity;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;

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
@Table(name = "membership_plan")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MembershipPlanEntity {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(nullable = false, length = 120)
	private String name;

	@Column(nullable = false, precision = 12, scale = 2)
	private BigDecimal price;

	@Column(name = "duration_days", nullable = false)
	private Integer durationDays;

	@Column(name = "pt_sessions", nullable = false)
	private Integer ptSessions;

	@Column(columnDefinition = "text[]")
	private List<String> benefits;

	@Column(columnDefinition = "text")
	private String terms;

	@Column(nullable = false)
	@Builder.Default
	private Boolean featured = false;

	@Column(name = "is_active", nullable = false)
	@Builder.Default
	private Boolean isActive = true;

	@Column(name = "created_at", nullable = false, updatable = false)
	@CreationTimestamp
	private OffsetDateTime createdAt;
}
