package com.fitness.fitness_backend.dto.response;

import java.time.Instant;

public record AuthResponse(String token, Instant expiresAt, UserDto user) {
}
