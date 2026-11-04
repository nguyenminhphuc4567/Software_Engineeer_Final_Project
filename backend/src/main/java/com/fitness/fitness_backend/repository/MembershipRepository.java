package com.fitness.fitness_backend.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.QueryHints;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import com.fitness.fitness_backend.entity.Membership;

import jakarta.persistence.LockModeType;
import jakarta.persistence.QueryHint;

public interface MembershipRepository extends JpaRepository<Membership, Long> {

	/**
	 * Khóa dòng gói trước khi trừ buổi, tránh hai request cùng đọc remaining = 1 rồi cùng ghi 0.
	 * Gọi sau khi đã khóa pt_schedule, cùng một thứ tự trong mọi transaction, để không deadlock.
	 */
	@Transactional
	@Lock(LockModeType.PESSIMISTIC_WRITE)
	@QueryHints(@QueryHint(name = "jakarta.persistence.lock.timeout", value = "3000"))
	@Query("select m from Membership m where m.id = :id")
	Optional<Membership> findByIdForUpdate(@Param("id") Long id);
}
