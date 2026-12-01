package com.fitness.fitness_backend.dto.request;

public record VerifyRegistrationOtpRequest(String email, String otp) {
}
