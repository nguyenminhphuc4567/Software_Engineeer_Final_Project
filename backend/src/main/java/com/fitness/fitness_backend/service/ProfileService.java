package com.fitness.fitness_backend.service;

import java.time.Clock;
import java.time.LocalDate;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fitness.fitness_backend.dto.request.UpdateProfileRequest;
import com.fitness.fitness_backend.dto.response.UserDto;
import com.fitness.fitness_backend.exception.ApiException;
import com.fitness.fitness_backend.repository.jdbc.AccountJdbcRepository;
import com.fitness.fitness_backend.security.AuthPrincipal;
import com.fitness.fitness_backend.validation.Validators;

@Service
public class ProfileService {

	private final AccountJdbcRepository accounts;

	private final Clock clock;

	public ProfileService(AccountJdbcRepository accounts, Clock clock) {
		this.accounts = accounts;
		this.clock = clock;
	}

	public UserDto me(AuthPrincipal who) {
		return accounts.findProfile(who.accountId()).orElseThrow(() -> ApiException.unauthorized("Tài khoản không còn tồn tại."));
	}

	@Transactional
	public UserDto updateMemberProfile(AuthPrincipal who, UpdateProfileRequest req) {
		if (!"MEMBER".equals(who.role())) {
			throw ApiException.forbidden("Chỉ hội viên mới cập nhật được hồ sơ này.");
		}
		if (req == null) {
			throw ApiException.badRequest("Thiếu dữ liệu hồ sơ.", java.util.Map.of());
		}
		String name = Validators.normalizeName(req.fullName());
		String avatar = req.avatar() == null || req.avatar().isBlank() ? null : req.avatar().trim();
		Validators.Errors errors = new Validators.Errors()
				.add("fullName", Validators.checkFullName(name))
				.add("avatar", Validators.checkAvatarUrl(avatar))
				.add("dob", Validators.checkDob(req.dob(), LocalDate.now(clock)))
				.add("heightCm", Validators.checkHeightCm(req.heightCm()))
				.add("weightKg", Validators.checkWeightKg(req.weightKg()));
		if (!errors.isEmpty()) {
			throw ApiException.badRequest("Hồ sơ chưa hợp lệ.", errors.asMap());
		}
		int rows = accounts.updateMemberProfile(who.accountId(), name, avatar, req.dob(), req.heightCm(), req.weightKg());
		if (rows == 0) {
			throw ApiException.notFound("Không tìm thấy hồ sơ hội viên.");
		}
		return me(who);
	}
}
