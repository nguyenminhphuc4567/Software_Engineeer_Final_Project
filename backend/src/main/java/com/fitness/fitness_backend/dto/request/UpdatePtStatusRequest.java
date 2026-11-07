package com.fitness.fitness_backend.dto.request;

import jakarta.validation.constraints.NotNull;

public record UpdatePtStatusRequest(@NotNull Boolean active) {
}
