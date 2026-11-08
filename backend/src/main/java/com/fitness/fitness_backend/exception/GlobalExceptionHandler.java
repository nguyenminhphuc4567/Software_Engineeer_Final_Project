package com.fitness.fitness_backend.exception;

import java.util.LinkedHashMap;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.server.ResponseStatusException;

import com.fitness.fitness_backend.dto.response.ApiError;
import com.fitness.fitness_backend.service.BookingException;

@RestControllerAdvice
public class GlobalExceptionHandler {

	private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

	@ExceptionHandler(ApiException.class)
	public ResponseEntity<ApiError> handleApi(ApiException ex) {
		return ResponseEntity.status(ex.getStatus()).body(new ApiError(ex.getMessage(), ex.getFieldErrors()));
	}

	/** Lỗi nghiệp vụ đặt lịch: 422 kèm thông điệp tiếng Việt để giao diện hiển thị. */
	@ExceptionHandler(BookingException.class)
	public ResponseEntity<ApiError> handleBooking(BookingException ex) {
		return ResponseEntity.status(HttpStatus.UNPROCESSABLE_ENTITY).body(new ApiError(ex.getMessage(), Map.of()));
	}

	/** Vi phạm unique index (email/SĐT/gói ACTIVE) lọt qua bước kiểm tra do hai request chạy đồng thời. */
	@ExceptionHandler(DuplicateKeyException.class)
	public ResponseEntity<ApiError> handleDuplicate(DuplicateKeyException ex) {
		log.warn("Duplicate key: {}", ex.getMostSpecificCause().getMessage());
		return ResponseEntity.status(HttpStatus.CONFLICT)
				.body(new ApiError("Dữ liệu đã tồn tại hoặc vừa được cập nhật bởi thao tác khác. Vui lòng thử lại.", Map.of()));
	}

	/** StaffBookingService / AdminPtService ném ResponseStatusException (404, 409...): giữ nguyên mã trạng thái. */
	@ExceptionHandler(ResponseStatusException.class)
	public ResponseEntity<ApiError> handleStatus(ResponseStatusException ex) {
		String message = ex.getReason() != null ? ex.getReason() : "Yêu cầu không thể thực hiện.";
		return ResponseEntity.status(ex.getStatusCode()).body(new ApiError(message, Map.of()));
	}

	/** @PreAuthorize từ chối: phải trả 403 (nếu để rơi vào handler chung bên dưới sẽ thành 500). */
	@ExceptionHandler(AccessDeniedException.class)
	public ResponseEntity<ApiError> handleDenied(AccessDeniedException ex) {
		return ResponseEntity.status(HttpStatus.FORBIDDEN)
				.body(new ApiError("Bạn không có quyền thực hiện thao tác này.", Map.of()));
	}

	@ExceptionHandler(AuthenticationException.class)
	public ResponseEntity<ApiError> handleAuth(AuthenticationException ex) {
		return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
				.body(new ApiError("Phiên đăng nhập không hợp lệ hoặc đã hết hạn. Vui lòng đăng nhập lại.", Map.of()));
	}

	/** @Valid thất bại: trả lỗi theo từng trường để giao diện hiển thị dưới ô nhập. */
	@ExceptionHandler(MethodArgumentNotValidException.class)
	public ResponseEntity<ApiError> handleInvalid(MethodArgumentNotValidException ex) {
		Map<String, String> errors = new LinkedHashMap<>();
		ex.getBindingResult().getFieldErrors().forEach(f -> errors.putIfAbsent(f.getField(), f.getDefaultMessage()));
		return ResponseEntity.badRequest().body(new ApiError("Dữ liệu gửi lên không hợp lệ.", errors));
	}

	@ExceptionHandler({ HttpMessageNotReadableException.class, MethodArgumentTypeMismatchException.class,
			MissingServletRequestParameterException.class })
	public ResponseEntity<ApiError> handleBadInput(Exception ex) {
		Map<String, String> errors = new LinkedHashMap<>();
		return ResponseEntity.badRequest().body(new ApiError("Dữ liệu gửi lên không hợp lệ.", errors));
	}

	@ExceptionHandler(Exception.class)
	public ResponseEntity<ApiError> handleOther(Exception ex) {
		log.error("Lỗi không mong đợi", ex);
		return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
				.body(new ApiError("Hệ thống đang gặp sự cố. Vui lòng thử lại sau.", Map.of()));
	}
}
