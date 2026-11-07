package com.fitness.fitness_backend.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Cột booking.cancel_reason dài tối đa 500. */
public record CancelBookingRequest(
		@NotBlank(message = "Lý do hủy không được để trống")
		@Size(max = 500, message = "Lý do hủy tối đa 500 ký tự")
		String reason) {
}
