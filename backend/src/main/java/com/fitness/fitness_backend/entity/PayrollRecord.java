package com.fitness.fitness_backend.entity;

import java.math.BigDecimal;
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
@Table(name = "payroll_record")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PayrollRecord {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(name = "account_id", nullable = false)
	private Long accountId;

	@Column(nullable = false, length = 7)
	private String month;

	@Column(name = "hours_worked", precision = 6, scale = 2)
	@Builder.Default
	private BigDecimal hoursWorked = BigDecimal.ZERO;

	@Column(name = "shows_taught")
	@Builder.Default
	private Integer showsTaught = 0;

	@Column(name = "base_salary", nullable = false, precision = 12, scale = 2)
	@Builder.Default
	private BigDecimal baseSalary = BigDecimal.ZERO;

	@Column(nullable = false, precision = 12, scale = 2)
	@Builder.Default
	private BigDecimal bonus = BigDecimal.ZERO;

	@Column(nullable = false, precision = 12, scale = 2)
	@Builder.Default
	private BigDecimal deductions = BigDecimal.ZERO;

	@Column(name = "net_salary", nullable = false, precision = 12, scale = 2)
	@Builder.Default
	private BigDecimal netSalary = BigDecimal.ZERO;

	@Column(nullable = false, length = 20)
	@Builder.Default
	private String status = "FINALIZED";

	@Column(name = "paid_at")
	private OffsetDateTime paidAt;

	@Column(columnDefinition = "text")
	private String note;

	@Column(name = "created_at", nullable = false, updatable = false)
	@CreationTimestamp
	private OffsetDateTime createdAt;
}
