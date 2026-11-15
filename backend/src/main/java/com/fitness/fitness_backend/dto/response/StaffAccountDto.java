package com.fitness.fitness_backend.dto.response;

import java.time.LocalDate;
import java.util.List;

public record StaffAccountDto(
    Long id,
    String fullName,
    String email,
    String phone,
    String title,
    String status,
    LocalDate joinedDate,
    List<String> permissions
) {}
