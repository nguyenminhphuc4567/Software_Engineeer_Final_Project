package com.fitness.fitness_backend.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import com.fitness.fitness_backend.entity.StaffProfile;

@Repository
public interface StaffProfileRepository extends JpaRepository<StaffProfile, Long> {
}
