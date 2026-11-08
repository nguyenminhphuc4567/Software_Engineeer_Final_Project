package com.fitness.fitness_backend.dto.response;

import java.time.LocalDate;

public record PtScheduleSlotDto(long id, long ptId, LocalDate date, String start, String end, String status) {
}
