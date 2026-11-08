package com.fitness.fitness_backend.service;

import java.util.Optional;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import com.fitness.fitness_backend.entity.AuditAction;
import com.fitness.fitness_backend.entity.AuditLog;
import com.fitness.fitness_backend.repository.AuditLogRepository;
import com.fitness.fitness_backend.sqlsafe.AccountLookupRepository;

import jakarta.persistence.EntityManager;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.ObjectMapper;

/**
 * Ghi audit log vào bảng audit_log của V1. Chạy chung transaction với nghiệp vụ gọi nó:
 * nghiệp vụ rollback thì audit cũng rollback.
 *
 * Hai cách ghi, tùy bảng:
 *  - Bảng có trigger audit ở DB (hiện là member_membership): KHÔNG gọi logChange, chỉ gọi
 *    {@link #bindActorForTriggers()} trước khi sửa. Gọi cả hai sẽ ra hai dòng log cho một thay đổi.
 *  - Bảng còn lại (booking, pt_profile...): gọi {@link #logChange}.
 *
 * oldValue/newValue nên là Map hoặc DTO phẳng, không truyền thẳng entity JPA
 * (lazy proxy làm Jackson lỗi, passwordHash lọt vào log).
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class AuditService {

	private final AuditLogRepository auditLogRepository;
	private final AccountLookupRepository accountLookupRepository;
	private final ObjectMapper objectMapper;
	private final EntityManager entityManager;

	@Transactional
	public AuditLog logChange(String entityName, Long entityId, AuditAction action,
							  Object oldValue, Object newValue) {
		AuditLog entry = AuditLog.builder()
				.actorId(currentActorId().orElse(null))
				.entityName(entityName)
				.entityId(String.valueOf(entityId))
				.action(action)
				.oldValue(toJson(oldValue))
				.newValue(toJson(newValue))
				.build();
		return auditLogRepository.save(entry);
	}

	/**
	 * Đặt app.actor_id (trong transaction hiện tại) để trigger fn_audit_membership biết ai thao tác.
	 * Gọi TRƯỚC khi sửa member_membership. Không có người đăng nhập thì actor_id của dòng log là NULL.
	 */
	@Transactional(propagation = Propagation.MANDATORY)
	public void bindActorForTriggers() {
		String actor = currentActorId().map(String::valueOf).orElse("");
		entityManager.createNativeQuery("select set_config('app.actor_id', :actor, true)")
				.setParameter("actor", actor)
				.getSingleResult();
	}

	/** account.id của người đang đăng nhập; tra theo email/SĐT là auth.getName(). */
	public Optional<Long> currentActorId() {
		Authentication auth = SecurityContextHolder.getContext().getAuthentication();
		if (auth == null || !auth.isAuthenticated() || "anonymousUser".equals(auth.getPrincipal())) {
			return Optional.empty();
		}
		return accountLookupRepository.findIdByEmailOrPhone(auth.getName());
	}

	private String toJson(Object value) {
		if (value == null) {
			return null;
		}
		try {
			return objectMapper.writeValueAsString(value);
		} catch (JacksonException e) {
			// Lỗi serialize không được làm hỏng nghiệp vụ chính. Chuỗi này vẫn là JSON hợp lệ cho cột jsonb.
			log.warn("Không serialize được giá trị audit: {}", e.getMessage());
			return "{\"error\":\"serialization_failed\"}";
		}
	}
}
