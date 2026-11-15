package com.fitness.fitness_backend.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.fitness.fitness_backend.entity.MembershipPlanEntity;

@Repository
public interface MembershipPlanRepository extends JpaRepository<MembershipPlanEntity, Long> {
	List<MembershipPlanEntity> findAllByOrderByIdAsc();
}
