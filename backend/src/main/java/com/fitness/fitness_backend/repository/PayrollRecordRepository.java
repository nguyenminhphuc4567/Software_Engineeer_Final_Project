package com.fitness.fitness_backend.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.fitness.fitness_backend.entity.PayrollRecord;

@Repository
public interface PayrollRecordRepository extends JpaRepository<PayrollRecord, Long> {
	List<PayrollRecord> findByMonth(String month);
	Optional<PayrollRecord> findByAccountIdAndMonth(Long accountId, String month);
}
