package com.fitness.fitness_backend.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.fitness.fitness_backend.entity.User;

public interface UserRepository extends JpaRepository<User, Long> {
}
