package com.fitness.fitness_backend.service;

import java.util.LinkedHashMap;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.fitness.fitness_backend.dto.response.PtStatusResponse;
import com.fitness.fitness_backend.entity.AuditAction;
import com.fitness.fitness_backend.repository.PtStatusRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class AdminPtService {

	private static final String ENTITY_NAME = "pt_profile";

	private final PtStatusRepository ptStatusRepository;
	private final AuditService auditService;

	/** Đặt trạng thái tường minh (idempotent): bấm đúp không làm đảo ngược ngoài ý muốn. */
	@Transactional
	public PtStatusResponse updateStatus(Long ptId, boolean active) {
		boolean current = ptStatusRepository.findActiveForUpdate(ptId)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy PT " + ptId));

		if (current == active) {
			return new PtStatusResponse(ptId, active, false);
		}

		ptStatusRepository.updateActive(ptId, active);
		auditService.logChange(ENTITY_NAME, ptId, AuditAction.UPDATE, snapshot(current), snapshot(active));

		return new PtStatusResponse(ptId, active, true);
	}

	private Map<String, Object> snapshot(boolean active) {
		Map<String, Object> m = new LinkedHashMap<>();
		m.put("is_active", active);
		return m;
	}
}
