package com.fitness.fitness_backend.config;

import java.time.Clock;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import com.fitness.fitness_backend.entity.PtSchedule;
import com.fitness.fitness_backend.security.LoginThrottle;
import com.fitness.fitness_backend.security.TokenCodec;

@Configuration
public class AppBeans {

	private static final Logger log = LoggerFactory.getLogger(AppBeans.class);

	/** Chỉ dùng khi chạy cục bộ. Production phải đặt biến môi trường APP_TOKEN_SECRET (>= 32 byte, ngẫu nhiên). */
	static final String DEV_SECRET = "dev-only-secret-change-me-0123456789abcdef";

	/** Mọi "hôm nay/hiện tại" của nghiệp vụ tính theo múi giờ phòng gym. */
	@Bean
	public Clock clock() {
		return Clock.system(PtSchedule.GYM_ZONE);
	}

	@Bean
	public PasswordEncoder passwordEncoder() {
		return new BCryptPasswordEncoder(10);
	}

	@Bean
	public TokenCodec tokenCodec(@Value("${app.security.token-secret:" + DEV_SECRET + "}") String secret,
			@Value("${app.security.token-ttl-hours:168}") long ttlHours, Clock clock) {
		if (DEV_SECRET.equals(secret)) {
			log.warn("Đang dùng khóa ký token mặc định cho môi trường dev. Hãy đặt APP_TOKEN_SECRET trước khi triển khai.");
		}
		return new TokenCodec(secret, ttlHours * 3600, clock);
	}

	/** 5 lần sai trong 15 phút thì tạm chặn đăng nhập với định danh đó. */
	@Bean
	public LoginThrottle loginThrottle(Clock clock) {
		return new LoginThrottle(5, 15 * 60, clock);
	}
}
