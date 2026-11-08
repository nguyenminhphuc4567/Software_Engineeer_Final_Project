package com.fitness.fitness_backend.dto.response;

import java.time.OffsetDateTime;

import com.fitness.fitness_backend.entity.Booking;

/** Phản hồi đặt lịch. Không trả entity trực tiếp để không lộ trường nhạy cảm (vd. password_hash của User). */
public record BookingDto(Long id, String code, Long memberId, Long ptId, Long scheduleId, Long membershipId,
		OffsetDateTime startTime, OffsetDateTime endTime, String note, String status) {

	public static BookingDto from(Booking b) {
		return new BookingDto(b.getId(), b.getCode(), b.getMember().getId(), b.getPt().getId(), b.getSchedule().getId(),
				b.getMembershipId(), b.getStartTime(), b.getEndTime(), b.getNote(), b.getStatus().name());
	}
}
