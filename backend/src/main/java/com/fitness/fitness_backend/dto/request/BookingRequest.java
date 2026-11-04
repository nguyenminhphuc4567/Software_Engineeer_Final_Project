package com.fitness.fitness_backend.dto.request;

import lombok.Data;

@Data
public class BookingRequest {

	private Long scheduleId;

	private Long ptId;

	private Long membershipId;

	private String note;
}
