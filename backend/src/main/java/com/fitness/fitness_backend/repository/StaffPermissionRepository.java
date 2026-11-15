package com.fitness.fitness_backend.repository;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import com.fitness.fitness_backend.entity.StaffPermissionEntity;

@Repository
public interface StaffPermissionRepository extends JpaRepository<StaffPermissionEntity, Long> {

    List<StaffPermissionEntity> findByAccountId(Long accountId);

    @Modifying
    @Query("DELETE FROM StaffPermissionEntity sp WHERE sp.accountId = :accountId")
    void deleteByAccountId(@Param("accountId") Long accountId);
}
