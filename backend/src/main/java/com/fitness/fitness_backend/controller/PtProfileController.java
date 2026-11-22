package com.fitness.fitness_backend.controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.fitness.fitness_backend.dto.request.UpdatePtPriceRequest;
import com.fitness.fitness_backend.dto.response.PtPriceResponse;
import com.fitness.fitness_backend.service.PtProfileService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/pt/profile")
@RequiredArgsConstructor
public class PtProfileController {

	private final PtProfileService profiles;

	@GetMapping("/price")
	public PtPriceResponse getPrice() {
		return profiles.getPrice();
	}

	@PutMapping("/price")
	public PtPriceResponse updatePrice(@Valid @RequestBody UpdatePtPriceRequest request) {
		return profiles.updatePrice(request);
	}
}
