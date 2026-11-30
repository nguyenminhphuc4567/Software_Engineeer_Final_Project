package com.fitness.fitness_backend.controller;

import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.fitness.fitness_backend.dto.request.UpdatePtAvatarRequest;
import com.fitness.fitness_backend.dto.response.PtAvatarResponse;
import com.fitness.fitness_backend.service.PtProfileService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/pt/profile")
@RequiredArgsConstructor
public class PtProfileController {

	private final PtProfileService profiles;

	@PutMapping("/avatar")
	public PtAvatarResponse updateAvatar(@RequestBody UpdatePtAvatarRequest request) {
		return profiles.updateAvatar(request);
	}
}
