package com.fitness.fitness_backend.entity;

import java.math.BigDecimal;
import java.time.OffsetDateTime;

import org.hibernate.annotations.CreationTimestamp;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "employee_profile")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class EmployeeProfile {

	@Id
	@Column(name = "account_id")
	private Long accountId;

	@Column(name = "employee_type", nullable = false, length = 20)
	private String employeeType;

	@Column(name = "employment_type", nullable = false, length = 30)
	@Builder.Default
	private String employmentType = "FULL_TIME";

	@Column(nullable = false, length = 100)
	private String position;

	@Column(name = "base_salary", nullable = false, precision = 12, scale = 2)
	@Builder.Default
	private BigDecimal baseSalary = BigDecimal.ZERO;

	@Column(name = "hourly_rate", nullable = false, precision = 12, scale = 2)
	@Builder.Default
	private BigDecimal hourlyRate = BigDecimal.ZERO;

	@Column(name = "show_rate", nullable = false, precision = 12, scale = 2)
	@Builder.Default
	private BigDecimal showRate = BigDecimal.ZERO;

	@Column(nullable = false, length = 20)
	@Builder.Default
	private String status = "ACTIVE";

	@Column(name = "created_at", nullable = false, updatable = false)
	@CreationTimestamp
	private OffsetDateTime createdAt;
}
