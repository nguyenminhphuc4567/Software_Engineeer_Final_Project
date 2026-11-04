package com.fitness.fitness_backend.dto.response;

import java.time.OffsetDateTime;

import com.fitness.fitness_backend.entity.Booking;

public record BookingResponse(Long id, Long ptId, Long scheduleId, OffsetDateTime startTime,
		OffsetDateTime endTime, String note, String status) {

	public static BookingResponse from(Booking booking) {
		return new BookingResponse(booking.getId(), booking.getPt().getId(), booking.getSchedule().getId(),
				booking.getStartTime(), booking.getEndTime(), booking.getNote(), booking.getStatus().name());
	}
}