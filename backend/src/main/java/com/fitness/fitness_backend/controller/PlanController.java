package com.fitness.fitness_backend.controller;

import java.math.BigDecimal;
import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.fitness.fitness_backend.dto.response.PlanDto;
import com.fitness.fitness_backend.service.PlanService;

@RestController
@RequestMapping("/api/plans")
public class PlanController {

	private final PlanService plans;

	public PlanController(PlanService plans) {
		this.plans = plans;
	}

	/** FR-05: GET /api/plans?durationDays=30&minPrice=0&maxPrice=1000000&sort=price_asc|price_desc|duration */
	@GetMapping
	public List<PlanDto> list(@RequestParam(required = false) Integer durationDays,
			@RequestParam(required = false) BigDecimal minPrice, @RequestParam(required = false) BigDecimal maxPrice,
			@RequestParam(required = false) String sort) {
		return plans.list(durationDays, minPrice, maxPrice, sort);
	}

	/** FR-06 */
	@GetMapping("/{id}")
	public PlanDto get(@PathVariable long id) {
		return plans.get(id);
	}
}
