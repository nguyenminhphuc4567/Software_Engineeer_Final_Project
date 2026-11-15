package com.fitness.fitness_backend.dto.request;

import jakarta.validation.constraints.NotBlank;

public record UpdateStaffStatusRequest(
    @NotBlank(message = "Trạng thái không được để trống (ACTIVE hoặc LOCKED)")
    String status
) {}
