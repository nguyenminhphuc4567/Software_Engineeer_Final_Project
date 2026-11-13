package com.fitness.fitness_backend.config;

import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

@Configuration
public class CorsConfig {

	/** Danh sách origin cách nhau bằng dấu phẩy, đọc từ app.cors.allowed-origins (biến CORS_ALLOWED_ORIGINS). */
	private final List<String> allowedOrigins;

	public CorsConfig(@Value("${app.cors.allowed-origins}") List<String> allowedOrigins) {
		// allowCredentials(true) không đi cùng "*": trình duyệt sẽ từ chối. Báo lỗi ngay lúc khởi động.
		if (allowedOrigins.isEmpty() || allowedOrigins.stream().anyMatch(o -> o.isBlank() || o.contains("*"))) {
			throw new IllegalStateException(
					"app.cors.allowed-origins phải liệt kê origin cụ thể (không dùng *, không để trống).");
		}
		this.allowedOrigins = allowedOrigins.stream().map(String::trim).toList();
	}

	@Bean
	public CorsConfigurationSource corsConfigurationSource() {
		CorsConfiguration config = new CorsConfiguration();
		config.setAllowedOrigins(allowedOrigins);
		config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
		config.setAllowedHeaders(List.of("*"));
		config.setAllowCredentials(true);
		config.setMaxAge(3600L);

		UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
		source.registerCorsConfiguration("/**", config);
		return source;
	}
}
