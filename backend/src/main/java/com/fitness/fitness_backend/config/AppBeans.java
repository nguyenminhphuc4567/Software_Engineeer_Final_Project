package com.fitness.fitness_backend.config;

import java.time.Clock;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import com.fitness.fitness_backend.entity.PtSchedule;
import com.fitness.fitness_backend.security.LoginThrottle;
import com.fitness.fitness_backend.security.TokenCodec;

@Configuration
public class AppBeans {

	private static final Logger log = LoggerFactory.getLogger(AppBeans.class);

	/** Khóa mặc định của profile dev (khai báo ở application-dev.properties). Ngoài dev/test, dùng khóa này sẽ bị từ chối. */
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
	public TokenCodec tokenCodec(@Value("${app.security.token-secret}") String secret,
			@Value("${app.security.access-token-ttl-seconds:3600}") long accessTtl,
			@Value("${app.security.refresh-token-ttl-seconds:604800}") long refreshTtl, Clock clock,
			Environment environment) {
		if (DEV_SECRET.equals(secret)) {
			if (!environment.acceptsProfiles(Profiles.of("dev", "test"))) {
				throw new IllegalStateException(
						"Đang dùng khóa ký token mặc định của dev ngoài profile dev. Hãy đặt APP_TOKEN_SECRET.");
			}
			log.warn("Đang dùng khóa ký token mặc định cho môi trường dev. Hãy đặt APP_TOKEN_SECRET trước khi triển khai.");
		}
		return new TokenCodec(secret, accessTtl, refreshTtl, clock);
	}

	/** 5 lần sai trong 15 phút thì tạm chặn đăng nhập với định danh đó. */
	@Bean
	public LoginThrottle loginThrottle(Clock clock) {
		return new LoginThrottle(5, 15 * 60, clock);
	}
}
