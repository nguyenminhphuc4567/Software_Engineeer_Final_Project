package com.fitness.fitness_backend.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

@Configuration
public class SecurityConfig {

	// TẠM THỜI: mở toàn bộ request. Cần siết lại khi làm chức năng đăng nhập.
	@Bean
	public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
		http
			.cors(Customizer.withDefaults())          // dùng bean CorsConfigurationSource ở CorsConfig
			.csrf(AbstractHttpConfigurer::disable)    // tắt CSRF để POST/PUT/DELETE không bị 403
			.authorizeHttpRequests(auth -> auth.anyRequest().permitAll());
		return http.build();
	}
	@Bean
	public PasswordEncoder passwordEncoder() {
		return new BCryptPasswordEncoder(10); // NFR-17: bcrypt, 10 vòng băm
	}
}