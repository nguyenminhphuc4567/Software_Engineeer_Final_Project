package com.fitness.fitness_backend.service;

/** Lỗi nghiệp vụ khi đặt lịch. Transaction của createBooking sẽ rollback. */
public class BookingException extends RuntimeException {

	public BookingException(String message) {
		super(message);
	}
}
