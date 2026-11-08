package com.fitness.fitness_backend.dto.response;

public record PtStatusResponse(Long ptId, boolean active, boolean changed) {
}
