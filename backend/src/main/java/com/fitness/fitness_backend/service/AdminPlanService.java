package com.fitness.fitness_backend.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fitness.fitness_backend.dto.request.AdminPlanRequest;
import com.fitness.fitness_backend.dto.response.AdminPlanResponse;
import com.fitness.fitness_backend.entity.MembershipPlanEntity;
import com.fitness.fitness_backend.exception.ApiException;
import com.fitness.fitness_backend.repository.MembershipPlanRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class AdminPlanService {

	private final MembershipPlanRepository planRepository;

	public List<AdminPlanResponse> getAllPlans() {
		return planRepository.findAllByOrderByIdAsc().stream().map(this::toResponse).toList();
	}

	@Transactional
	public AdminPlanResponse createPlan(AdminPlanRequest request) {
		MembershipPlanEntity entity = MembershipPlanEntity.builder()
				.name(request.name().trim())
				.price(request.price())
				.durationDays(request.durationDays())
				.ptSessions(request.ptSessions() != null ? request.ptSessions() : 0)
				.benefits(request.benefits() != null ? request.benefits() : List.of())
				.terms(request.terms())
				.featured(Boolean.TRUE.equals(request.featured()))
				.isActive(request.isActive() == null || Boolean.TRUE.equals(request.isActive()))
				.build();
		return toResponse(planRepository.save(entity));
	}

	@Transactional
	public AdminPlanResponse updatePlan(Long id, AdminPlanRequest request) {
		MembershipPlanEntity entity = planRepository.findById(id)
				.orElseThrow(() -> ApiException.notFound("Không tìm thấy gói tập id: " + id));
		entity.setName(request.name().trim());
		entity.setPrice(request.price());
		entity.setDurationDays(request.durationDays());
		entity.setPtSessions(request.ptSessions() != null ? request.ptSessions() : 0);
		if (request.benefits() != null) entity.setBenefits(request.benefits());
		if (request.terms() != null) entity.setTerms(request.terms());
		if (request.featured() != null) entity.setFeatured(request.featured());
		if (request.isActive() != null) entity.setIsActive(request.isActive());
		return toResponse(planRepository.save(entity));
	}

	@Transactional
	public AdminPlanResponse updateStatus(Long id, boolean active) {
		MembershipPlanEntity entity = planRepository.findById(id)
				.orElseThrow(() -> ApiException.notFound("Không tìm thấy gói tập id: " + id));
		entity.setIsActive(active);
		return toResponse(planRepository.save(entity));
	}

	private AdminPlanResponse toResponse(MembershipPlanEntity p) {
		return new AdminPlanResponse(
				p.getId(),
				p.getName(),
				p.getPrice(),
				p.getDurationDays(),
				p.getPtSessions(),
				p.getBenefits() != null ? p.getBenefits() : List.of(),
				p.getTerms(),
				p.getFeatured(),
				p.getIsActive(),
				Boolean.TRUE.equals(p.getIsActive()) ? "ACTIVE" : "INACTIVE"
		);
	}
}
