package com.fitness.fitness_backend.service;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Service;

import com.fitness.fitness_backend.dto.response.PlanDto;
import com.fitness.fitness_backend.dto.response.PageResponse;
import com.fitness.fitness_backend.exception.ApiException;
import com.fitness.fitness_backend.repository.jdbc.PlanJdbcRepository;
import com.fitness.fitness_backend.validation.Validators;

@Service
public class PlanService {

	private static final BigDecimal MAX_PRICE = new BigDecimal("1000000000");

	/** Whitelist: chỉ các giá trị này được ghép vào ORDER BY. */
	private static final Map<String, String> SORTS = Map.of(
			"price_asc", "price ASC, id ASC",
			"price_desc", "price DESC, id ASC",
			"duration", "duration_days ASC, id ASC");

	private final PlanJdbcRepository plans;

	public PlanService(PlanJdbcRepository plans) {
		this.plans = plans;
	}

	public List<PlanDto> list(Integer durationDays, BigDecimal minPrice, BigDecimal maxPrice, String sort) {
		return listPage(durationDays, minPrice, maxPrice, sort, 0, 20).items();
	}

	public PageResponse<PlanDto> listPage(Integer durationDays, BigDecimal minPrice, BigDecimal maxPrice,
			String sort, int page, int size) {
		Validators.Errors errors = new Validators.Errors();
		if (durationDays != null && (durationDays < 1 || durationDays > 3650)) {
			errors.add("durationDays", "Thời hạn lọc phải từ 1 đến 3650 ngày.");
		}
		if (minPrice != null && (minPrice.signum() < 0 || minPrice.compareTo(MAX_PRICE) > 0)) {
			errors.add("minPrice", "Giá tối thiểu không hợp lệ.");
		}
		if (maxPrice != null && (maxPrice.signum() < 0 || maxPrice.compareTo(MAX_PRICE) > 0)) {
			errors.add("maxPrice", "Giá tối đa không hợp lệ.");
		}
		if (minPrice != null && maxPrice != null && minPrice.compareTo(maxPrice) > 0) {
			errors.add("minPrice", "Giá tối thiểu không được lớn hơn giá tối đa.");
		}
		if (page < 0) errors.add("page", "Trang phải lớn hơn hoặc bằng 0.");
		if (size < 1 || size > 20) errors.add("size", "Kích thước trang phải từ 1 đến 20.");
		String orderBy = "id ASC";
		if (sort != null && !sort.isBlank()) {
			orderBy = SORTS.get(sort);
			if (orderBy == null) {
				errors.add("sort", "Kiểu sắp xếp không hợp lệ.");
				orderBy = "id ASC";
			}
		}
		if (!errors.isEmpty()) {
			throw ApiException.badRequest("Bộ lọc gói tập không hợp lệ.", errors.asMap());
		}
		return plans.findActivePage(durationDays, minPrice, maxPrice, orderBy, page, size);
	}

	public PlanDto get(long id) {
		return plans.findActiveById(id).orElseThrow(() -> ApiException.notFound("Không tìm thấy gói tập hoặc gói đã ngừng áp dụng."));
	}
}
