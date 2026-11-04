package com.fitness.fitness_backend.dto.response;

/** Định dạng lỗi thống nhất: client dựa vào code, không dựa vào nội dung message. */
public record ApiError(String code, String message) {
}