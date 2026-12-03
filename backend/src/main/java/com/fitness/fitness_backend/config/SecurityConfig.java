package com.fitness.fitness_backend.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

import com.fitness.fitness_backend.repository.jdbc.AccountJdbcRepository;
import com.fitness.fitness_backend.security.TokenAuthFilter;
import com.fitness.fitness_backend.security.TokenCodec;
import com.fitness.fitness_backend.security.ApiRateLimitFilter;
import java.time.Clock;

@Configuration
@EnableMethodSecurity // bật @PreAuthorize trên StaffController/AdminController
public class SecurityConfig {

	private static final String UNAUTHORIZED_JSON = "{\"message\":\"Phiên đăng nhập không hợp lệ hoặc đã hết hạn. Vui lòng đăng nhập lại.\",\"errors\":{}}";

	private static final String FORBIDDEN_JSON = "{\"message\":\"Bạn không có quyền thực hiện thao tác này.\",\"errors\":{}}";

	@Bean
	public SecurityFilterChain securityFilterChain(HttpSecurity http, TokenCodec tokens, AccountJdbcRepository accounts, Clock clock)
			throws Exception {
		http
			.cors(Customizer.withDefaults())          // dùng bean CorsConfigurationSource ở CorsConfig
			.csrf(AbstractHttpConfigurer::disable)    // API stateless dùng Bearer token, không dùng cookie phiên
			.sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
			.formLogin(AbstractHttpConfigurer::disable)
			.httpBasic(AbstractHttpConfigurer::disable)
			.logout(AbstractHttpConfigurer::disable)
			.authorizeHttpRequests(auth -> auth
				.requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
				.requestMatchers("/api/health", "/error").permitAll()
				.requestMatchers(HttpMethod.POST, "/api/auth/register", "/api/auth/login", "/api/auth/refresh").permitAll()
				.requestMatchers(HttpMethod.GET, "/api/plans", "/api/plans/*").permitAll()
				.requestMatchers("/api/bookings/pt", "/api/bookings/*/confirm", "/api/bookings/*/reject", "/api/bookings/*/complete").hasRole("PT")
				.requestMatchers("/api/memberships/**", "/api/bookings/**").hasRole("MEMBER")
				.requestMatchers("/api/staff/**").hasAnyRole("ADMIN", "STAFF")
				.requestMatchers("/api/admin/plans/**", "/api/admin/payroll/**").hasAnyRole("ADMIN", "STAFF")
				.requestMatchers("/api/admin/**").hasRole("ADMIN")
				.requestMatchers("/api/me/**").authenticated()
				.anyRequest().authenticated())
			.exceptionHandling(ex -> ex
				.authenticationEntryPoint((req, res, e) -> {
					res.setStatus(401);
					res.setContentType(MediaType.APPLICATION_JSON_VALUE + ";charset=UTF-8");
					res.getWriter().write(UNAUTHORIZED_JSON);
				})
				.accessDeniedHandler((req, res, e) -> {
					res.setStatus(403);
					res.setContentType(MediaType.APPLICATION_JSON_VALUE + ";charset=UTF-8");
					res.getWriter().write(FORBIDDEN_JSON);
				}))
			.addFilterBefore(new TokenAuthFilter(tokens, accounts), UsernamePasswordAuthenticationFilter.class)
			.addFilterAfter(new ApiRateLimitFilter(clock), TokenAuthFilter.class);
		return http.build();
	}
}
