package com.fitness.fitness_backend.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.fitness.fitness_backend.entity.MemberProfile;

public interface MemberProfileRepository extends JpaRepository<MemberProfile, Long> {
}