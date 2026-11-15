package com.fitness.fitness_backend.dto.request;

import java.util.List;
import jakarta.validation.constraints.NotNull;

public record UpdateStaffPermissionsRequest(
    @NotNull(message = "Danh sách quyền không được null")
    List<String> permissions
) {}
