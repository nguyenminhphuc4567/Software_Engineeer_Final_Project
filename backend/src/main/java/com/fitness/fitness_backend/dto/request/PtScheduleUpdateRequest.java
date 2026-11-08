package com.fitness.fitness_backend.dto.request;

import java.util.List;

public record PtScheduleUpdateRequest(List<SlotUpdate> slots) {
	public record SlotUpdate(long id, boolean available) {
	}
}
