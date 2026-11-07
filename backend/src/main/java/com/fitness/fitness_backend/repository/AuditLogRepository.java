package com.fitness.fitness_backend.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import com.fitness.fitness_backend.entity.AuditLog;

public interface AuditLogRepository extends JpaRepository<AuditLog, Long> {

	Page<AuditLog> findByEntityNameAndEntityIdOrderByCreatedAtDesc(
			String entityName, String entityId, Pageable pageable);
}
