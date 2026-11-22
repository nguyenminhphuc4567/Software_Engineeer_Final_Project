package com.fitness.fitness_backend.dto.request;

import java.math.BigDecimal;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;

public record UpdatePtPriceRequest(
		@NotNull(message = "Vui lòng nhập giá một buổi tập.")
		@DecimalMin(value = "1.00", message = "Giá một buổi tập phải lớn hơn 0.")
		@Digits(integer = 10, fraction = 2, message = "Giá tối đa 10 chữ số và 2 chữ số thập phân.")
		BigDecimal price
) {}
