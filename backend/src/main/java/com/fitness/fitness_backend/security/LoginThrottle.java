package com.fitness.fitness_backend.security;

import java.time.Clock;
import java.util.concurrent.ConcurrentHashMap;

/** Giới hạn đoán mật khẩu: quá {@code maxFailures} lần sai trong {@code windowSeconds} thì tạm chặn theo định danh. */
public final class LoginThrottle {

	private record Entry(int failures, long windowStart) {
	}

	private final ConcurrentHashMap<String, Entry> entries = new ConcurrentHashMap<>();

	private final int maxFailures;

	private final long windowSeconds;

	private final Clock clock;

	public LoginThrottle(int maxFailures, long windowSeconds, Clock clock) {
		this.maxFailures = maxFailures;
		this.windowSeconds = windowSeconds;
		this.clock = clock;
	}

	public boolean isBlocked(String key) {
		Entry e = entries.get(key);
		if (e == null) {
			return false;
		}
		if (clock.instant().getEpochSecond() - e.windowStart() >= windowSeconds) {
			entries.remove(key, e);
			return false;
		}
		return e.failures() >= maxFailures;
	}

	public void recordFailure(String key) {
		long now = clock.instant().getEpochSecond();
		entries.merge(key, new Entry(1, now), (old, ignored) ->
				now - old.windowStart() >= windowSeconds ? new Entry(1, now) : new Entry(old.failures() + 1, old.windowStart()));
		if (entries.size() > 10_000) {
			entries.entrySet().removeIf(en -> now - en.getValue().windowStart() >= windowSeconds);
		}
	}

	public void reset(String key) {
		entries.remove(key);
	}
}
