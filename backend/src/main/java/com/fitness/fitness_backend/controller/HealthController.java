package com.fitness.fitness_backend.controller;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * GET /api/health: frontend (ApiHealthStatus) gọi mỗi 30 giây.
 * Chỉ trả status "OK" khi truy vấn thử vào PostgreSQL thành công. DB lỗi -> HTTP 503,
 * frontend sẽ hiện "Chưa kết nối API server". Không trả chi tiết lỗi ra ngoài.
 */
@RestController
@RequestMapping("/api")
public class HealthController {

	private final JdbcTemplate jdbc;

	public HealthController(JdbcTemplate jdbc) {
		this.jdbc = jdbc;
	}

	@GetMapping("/health")
	public ResponseEntity<Map<String, Object>> health() {
		Map<String, Object> body = new LinkedHashMap<>();
		body.put("time", Instant.now().toString());
		try {
			Integer one = jdbc.queryForObject("select 1", Integer.class);
			boolean up = one != null && one == 1;
			body.put("status", up ? "OK" : "DOWN");
			body.put("database", up ? "UP" : "DOWN");
			return ResponseEntity.status(up ? HttpStatus.OK : HttpStatus.SERVICE_UNAVAILABLE).body(body);
		} catch (RuntimeException e) {
			body.put("status", "DOWN");
			body.put("database", "DOWN");
			return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(body);
		}
	}
}
