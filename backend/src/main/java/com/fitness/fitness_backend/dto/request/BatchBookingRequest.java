package com.fitness.fitness_backend.dto.request;

import java.util.List;

import lombok.Data;

/** Đặt nhiều khung giờ cùng lúc với cùng một PT, trừ nhiều buổi từ cùng một gói. */
@Data
public class BatchBookingRequest {

	private Long ptId;

	private Long membershipId;

	private List<Long> scheduleIds;

	private String note;
}
