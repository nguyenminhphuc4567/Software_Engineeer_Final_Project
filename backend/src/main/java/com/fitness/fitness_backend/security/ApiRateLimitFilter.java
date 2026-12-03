package com.fitness.fitness_backend.security;

import java.io.IOException;
import java.time.Clock;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

import org.springframework.http.MediaType;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

/** Fixed-window limit: tối đa 50 request/phút cho mỗi tài khoản hoặc IP chưa đăng nhập. */
public final class ApiRateLimitFilter extends OncePerRequestFilter {

	private static final int LIMIT = 50;
	private static final long WINDOW_SECONDS = 60;
	private final Clock clock;
	private final ConcurrentHashMap<String, Window> windows = new ConcurrentHashMap<>();
	private final AtomicInteger calls = new AtomicInteger();

	public ApiRateLimitFilter(Clock clock) { this.clock = clock; }

	@Override
	protected boolean shouldNotFilter(HttpServletRequest request) {
		// Chỉ giới hạn người đã xác thực; đăng nhập/đăng ký có cơ chế chống lạm dụng riêng.
		Authentication auth = SecurityContextHolder.getContext().getAuthentication();
		return !request.getRequestURI().startsWith("/api/") || auth == null || !auth.isAuthenticated()
				|| !(auth.getPrincipal() instanceof AuthPrincipal);
	}

	@Override
	protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
			throws ServletException, IOException {
		String key = rateKey(request);
		long now = clock.instant().getEpochSecond();
		long windowStart = now - now % WINDOW_SECONDS;
		Window window = windows.compute(key, (ignored, current) -> current == null || current.start != windowStart
				? new Window(windowStart, new AtomicInteger()) : current);
		int used = window.count.incrementAndGet();
		if (calls.incrementAndGet() % 256 == 0) windows.entrySet().removeIf(e -> e.getValue().start < windowStart);
		long retryAfter = Math.max(1, windowStart + WINDOW_SECONDS - now);
		response.setHeader("X-RateLimit-Limit", String.valueOf(LIMIT));
		response.setHeader("X-RateLimit-Remaining", String.valueOf(Math.max(0, LIMIT - used)));
		if (used > LIMIT) {
			response.setStatus(429);
			response.setHeader("Retry-After", String.valueOf(retryAfter));
			response.setContentType(MediaType.APPLICATION_JSON_VALUE + ";charset=UTF-8");
			response.getWriter().write("{\"message\":\"Bạn thao tác quá nhanh. Vui lòng thử lại sau ít phút.\",\"errors\":{}}");
			return;
		}
		chain.doFilter(request, response);
	}

	private static String rateKey(HttpServletRequest request) {
		Authentication auth = SecurityContextHolder.getContext().getAuthentication();
		if (auth != null && auth.isAuthenticated() && auth.getPrincipal() instanceof AuthPrincipal principal)
			return "account:" + principal.accountId();
		return "ip:" + (request.getRemoteAddr() == null ? "unknown" : request.getRemoteAddr());
	}

	private record Window(long start, AtomicInteger count) { }
}
