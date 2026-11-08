package com.fitness.fitness_backend.dto.response;

import java.util.Map;

/** Thân lỗi chuẩn: message hiển thị được + lỗi theo từng trường (nếu có). */
public record ApiError(String message, Map<String, String> errors) {
}
