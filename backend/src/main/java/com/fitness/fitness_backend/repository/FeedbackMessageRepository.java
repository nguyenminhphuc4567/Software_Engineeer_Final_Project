package com.fitness.fitness_backend.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.fitness.fitness_backend.entity.FeedbackMessage;

@Repository
public interface FeedbackMessageRepository extends JpaRepository<FeedbackMessage, Long> {

	List<FeedbackMessage> findByThreadAccountIdOrderByCreatedAtAsc(Long threadAccountId);
}
