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
 * Token phiên ký HMAC-SHA256, dạng {@code v1.<payload>.<chữ ký>} (base64url).
 * Payload: {@code accountId|role|hết hạn (epoch giây)}. Không phụ thuộc thư viện ngoài.
 * Server vẫn tra DB mỗi request để chặn tài khoản bị khóa.
 */
public final class TokenCodec {

	private static final String VERSION = "v1";

	private static final String HMAC = "HmacSHA256";

	private final byte[] secret;

	private final long ttlSeconds;

	private final Clock clock;

	public TokenCodec(String secret, long ttlSeconds, Clock clock) {
		if (secret == null || secret.getBytes(StandardCharsets.UTF_8).length < 32) {
			throw new IllegalStateException("app.security.token-secret phải dài tối thiểu 32 byte.");
		}
		if (ttlSeconds <= 0) {
			throw new IllegalStateException("app.security.token-ttl-hours phải lớn hơn 0.");
		}
		this.secret = secret.getBytes(StandardCharsets.UTF_8);
		this.ttlSeconds = ttlSeconds;
		this.clock = clock;
	}

	public long expiresAtEpochSecond(long issuedAtEpochSecond) {
		return issuedAtEpochSecond + ttlSeconds;
	}

	public String issue(long accountId, String role) {
		long exp = expiresAtEpochSecond(clock.instant().getEpochSecond());
		String payload = b64(accountId + "|" + role + "|" + exp);
		return VERSION + "." + payload + "." + sign(VERSION + "." + payload);
	}

	/** Trả về danh tính + thời điểm hết hạn nếu token hợp lệ và chưa hết hạn. */
	public Optional<Verified> verify(String token) {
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
			if (f.length != 3) {
				return Optional.empty();
			}
			long id = Long.parseLong(f[0]);
			long exp = Long.parseLong(f[2]);
			if (id <= 0 || exp <= clock.instant().getEpochSecond()) {
				return Optional.empty();
			}
			return Optional.of(new Verified(id, f[1], exp));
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

	public record Verified(long accountId, String role, long expiresAtEpochSecond) {
	}
}
