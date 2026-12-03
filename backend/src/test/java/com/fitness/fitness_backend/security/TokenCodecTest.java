package com.fitness.fitness_backend.security;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;

import org.junit.jupiter.api.Test;

class TokenCodecTest {

	private final Clock clock = Clock.fixed(Instant.parse("2026-12-02T00:00:00Z"), ZoneOffset.UTC);
	private final TokenCodec codec = new TokenCodec("test-secret-with-at-least-32-characters", 3600, 604800, clock);

	@Test
	void accessAndRefreshTokensHaveDifferentPurposesAndExpiry() {
		String access = codec.issueAccess(7, "MEMBER");
		String refresh = codec.issueRefresh(7, "MEMBER");
		assertEquals(Instant.parse("2026-12-02T01:00:00Z").getEpochSecond(), codec.verify(access).orElseThrow().expiresAtEpochSecond());
		assertEquals(Instant.parse("2026-12-09T00:00:00Z").getEpochSecond(), codec.verifyRefresh(refresh).orElseThrow().expiresAtEpochSecond());
		assertTrue(codec.verify(access).isPresent());
		assertFalse(codec.verify(refresh).isPresent());
		assertTrue(codec.verifyRefresh(access).isEmpty());
	}

	@Test
	void rejectsTamperedAndExpiredTokens() {
		String token = codec.issueAccess(7, "MEMBER");
		assertTrue(codec.verify(token + "x").isEmpty());
		TokenCodec expired = new TokenCodec("test-secret-with-at-least-32-characters", 1, 7, clock);
		String shortLived = expired.issueAccess(7, "MEMBER");
		TokenCodec after = new TokenCodec("test-secret-with-at-least-32-characters", 3600, 604800,
				Clock.offset(clock, java.time.Duration.ofSeconds(2)));
		assertTrue(after.verify(shortLived).isEmpty());
	}
}
