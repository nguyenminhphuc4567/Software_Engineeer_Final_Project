package com.fitness.fitness_backend.security;

import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.time.Clock;
import java.util.Base64;
import java.util.Optional;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

/**
 * Token ký HMAC-SHA256. Payload có mục đích access/refresh để refresh token không thể dùng gọi API.
 * Server vẫn tra DB mỗi request để chặn tài khoản bị khóa.
 */
public final class TokenCodec {

	private static final String VERSION = "v2";

	private static final String HMAC = "HmacSHA256";

	private final byte[] secret;

	private final long accessTtlSeconds;
	private final long refreshTtlSeconds;

	private final Clock clock;

	public TokenCodec(String secret, long ttlSeconds, Clock clock) {
		this(secret, ttlSeconds, Math.max(ttlSeconds + 1, ttlSeconds * 7), clock);
	}

	public TokenCodec(String secret, long accessTtlSeconds, long refreshTtlSeconds, Clock clock) {
		if (secret == null || secret.getBytes(StandardCharsets.UTF_8).length < 32) {
			throw new IllegalStateException("app.security.token-secret phải dài tối thiểu 32 byte.");
		}
		if (accessTtlSeconds <= 0 || refreshTtlSeconds <= 0 || accessTtlSeconds >= refreshTtlSeconds) {
			throw new IllegalStateException("Thời hạn access token phải dương và ngắn hơn refresh token.");
		}
		this.secret = secret.getBytes(StandardCharsets.UTF_8);
		this.accessTtlSeconds = accessTtlSeconds;
		this.refreshTtlSeconds = refreshTtlSeconds;
		this.clock = clock;
	}

	public long accessExpiresAtEpochSecond(long issuedAtEpochSecond) {
		return issuedAtEpochSecond + accessTtlSeconds;
	}

	public long refreshExpiresAtEpochSecond(long issuedAtEpochSecond) {
		return issuedAtEpochSecond + refreshTtlSeconds;
	}

	/** Compatibility alias: regular tokens are access tokens. */
	public long expiresAtEpochSecond(long issuedAtEpochSecond) { return accessExpiresAtEpochSecond(issuedAtEpochSecond); }

	public String issue(long accountId, String role) {
		return issueAccess(accountId, role);
	}

	public String issueAccess(long accountId, String role) { return issue(accountId, role, "access", accessTtlSeconds); }

	public String issueRefresh(long accountId, String role) { return issue(accountId, role, "refresh", refreshTtlSeconds); }

	private String issue(long accountId, String role, String kind, long ttlSeconds) {
		long exp = clock.instant().getEpochSecond() + ttlSeconds;
		String payload = b64(accountId + "|" + role + "|" + kind + "|" + exp);
		return VERSION + "." + payload + "." + sign(VERSION + "." + payload);
	}

	/** Trả về danh tính + thời điểm hết hạn nếu token hợp lệ và chưa hết hạn. */
	public Optional<Verified> verify(String token) {
		return verifyKind(token, "access");
	}

	public Optional<Verified> verifyRefresh(String token) {
		return verifyKind(token, "refresh");
	}

	private Optional<Verified> verifyKind(String token, String expectedKind) {
		if (token == null || token.length() > 512) {
			return Optional.empty();
		}
		String[] parts = token.split("\\.", -1);
		if (parts.length != 3 || !VERSION.equals(parts[0])) {
			return Optional.empty();
		}
		byte[] expected = sign(parts[0] + "." + parts[1]).getBytes(StandardCharsets.UTF_8);
		byte[] actual = parts[2].getBytes(StandardCharsets.UTF_8);
		if (!MessageDigest.isEqual(expected, actual)) {
			return Optional.empty();
		}
		try {
			String payload = new String(Base64.getUrlDecoder().decode(parts[1]), StandardCharsets.UTF_8);
			String[] f = payload.split("\\|", -1);
			if (f.length != 4 || !expectedKind.equals(f[2])) {
				return Optional.empty();
			}
			long id = Long.parseLong(f[0]);
			long exp = Long.parseLong(f[3]);
			if (id <= 0 || exp <= clock.instant().getEpochSecond()) {
				return Optional.empty();
			}
			return Optional.of(new Verified(id, f[1], exp, expectedKind));
		}
		catch (IllegalArgumentException ex) {
			return Optional.empty();
		}
	}

	private String sign(String data) {
		try {
			Mac mac = Mac.getInstance(HMAC);
			mac.init(new SecretKeySpec(secret, HMAC));
			return Base64.getUrlEncoder().withoutPadding().encodeToString(mac.doFinal(data.getBytes(StandardCharsets.UTF_8)));
		}
		catch (GeneralSecurityException ex) {
			throw new IllegalStateException(ex);
		}
	}

	private static String b64(String s) {
		return Base64.getUrlEncoder().withoutPadding().encodeToString(s.getBytes(StandardCharsets.UTF_8));
	}

	public record Verified(long accountId, String role, long expiresAtEpochSecond, String kind) {
	}
}
