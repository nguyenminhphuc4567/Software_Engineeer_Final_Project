package com.fitness.fitness_backend.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** Hồ sơ Member. account_id vừa là khóa chính vừa là khóa ngoại tới account.id. */
@Entity
@Table(name = "member_profile")
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MemberProfile {

	@Id
	@Column(name = "account_id")
	private Long accountId;

	@Column(name = "full_name", nullable = false, length = 120)
	private String fullName;
}