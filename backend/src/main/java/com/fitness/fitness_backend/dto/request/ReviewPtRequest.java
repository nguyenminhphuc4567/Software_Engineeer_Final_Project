package com.fitness.fitness_backend.dto.request;

import jakarta.validation.constraints.NotNull;

public record ReviewPtRequest(@NotNull Boolean approved) {}
