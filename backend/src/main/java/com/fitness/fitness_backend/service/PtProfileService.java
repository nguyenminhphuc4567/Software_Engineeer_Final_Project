package com.fitness.fitness_backend.service;

import java.util.Base64;
import java.util.Map;

import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fitness.fitness_backend.dto.request.UpdatePtAvatarRequest;
import com.fitness.fitness_backend.dto.response.PtAvatarResponse;
import com.fitness.fitness_backend.exception.ApiException;
import com.fitness.fitness_backend.security.CurrentUser;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class PtProfileService {
	private static final int MAX_AVATAR_DATA_URL_CHARS = 1_400_000;
	private static final int MAX_AVATAR_BYTES = 1_000_000;
	private static final String JPEG_DATA_URL_PREFIX = "data:image/jpeg;base64,";

	private final NamedParameterJdbcTemplate jdbc;

	@Transactional
	public PtAvatarResponse updateAvatar(UpdatePtAvatarRequest request) {
		long accountId = CurrentUser.requireRole("PT").accountId();
		String avatar = request == null ? null : request.avatar();
		if (avatar != null && !avatar.isBlank()) {
			validateAvatar(avatar);
		} else {
			avatar = null;
		}

		int updated = jdbc.update("UPDATE pt_profile SET avatar = :avatar WHERE account_id = :id",
				new MapSqlParameterSource().addValue("avatar", avatar).addValue("id", accountId));
		if (updated == 0) {
			throw ApiException.notFound("Không tìm thấy hồ sơ PT.");
		}
		return new PtAvatarResponse(avatar);
	}

	private static void validateAvatar(String avatar) {
		if (avatar.length() > MAX_AVATAR_DATA_URL_CHARS || !avatar.startsWith(JPEG_DATA_URL_PREFIX)) {
			throw ApiException.badRequest("Ảnh đại diện không hợp lệ hoặc quá lớn. Hãy chọn lại ảnh.",
					Map.of("avatar", "Ảnh JPEG đã nén không được vượt quá 1 MB."));
		}
		String encoded = avatar.substring(JPEG_DATA_URL_PREFIX.length());
		try {
			byte[] bytes = Base64.getDecoder().decode(encoded);
			if (bytes.length < 3 || bytes.length > MAX_AVATAR_BYTES
					|| (bytes[0] & 0xff) != 0xff || (bytes[1] & 0xff) != 0xd8 || (bytes[2] & 0xff) != 0xff) {
				throw new IllegalArgumentException("Invalid JPEG payload");
			}
		} catch (IllegalArgumentException ex) {
			throw ApiException.badRequest("Ảnh đại diện không hợp lệ hoặc quá lớn. Hãy chọn lại ảnh.",
					Map.of("avatar", "Chỉ chấp nhận ảnh JPEG hợp lệ, tối đa 1 MB sau khi nén."));
		}
	}
}
