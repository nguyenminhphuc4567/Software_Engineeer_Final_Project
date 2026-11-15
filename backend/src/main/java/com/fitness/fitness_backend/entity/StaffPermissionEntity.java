package com.fitness.fitness_backend.entity;

import java.time.OffsetDateTime;
import org.hibernate.annotations.CreationTimestamp;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "staff_permission")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class StaffPermissionEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "account_id", nullable = false)
    private Long accountId;

    @Column(name = "permission_code", nullable = false, length = 50)
    private String permissionCode;

    @Column(name = "granted_at", nullable = false, updatable = false)
    @CreationTimestamp
    private OffsetDateTime grantedAt;
}
