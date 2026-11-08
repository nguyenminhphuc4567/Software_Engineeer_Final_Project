package com.fitness.fitness_backend.dto.request;

/** identifier: email hoặc số điện thoại. */
public record LoginRequest(String identifier, String password) {
}
