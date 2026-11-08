package com.fitness.fitness_backend.controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.fitness.fitness_backend.dto.request.UpdateProfileRequest;
import com.fitness.fitness_backend.dto.response.UserDto;
import com.fitness.fitness_backend.security.CurrentUser;
import com.fitness.fitness_backend.service.ProfileService;

/** Danh tính và hồ sơ của chính người đăng nhập. Id luôn lấy từ token. */
@RestController
@RequestMapping("/api/me")
public class MeController {

	private final ProfileService profiles;

	public MeController(ProfileService profiles) {
		this.profiles = profiles;
	}

	@GetMapping
	public UserDto me() {
		return profiles.me(CurrentUser.require());
	}

	@PutMapping("/profile")
	public UserDto updateProfile(@RequestBody UpdateProfileRequest request) {
		return profiles.updateMemberProfile(CurrentUser.require(), request);
	}
}
