package com.fitness.fitness_backend.service;

import java.math.BigDecimal;
import java.util.Map;

import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fitness.fitness_backend.dto.request.UpdatePtPriceRequest;
import com.fitness.fitness_backend.dto.response.PtPriceResponse;
import com.fitness.fitness_backend.entity.AuditAction;
import com.fitness.fitness_backend.exception.ApiException;
import com.fitness.fitness_backend.security.CurrentUser;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class PtProfileService {

	private final NamedParameterJdbcTemplate jdbc;
	private final AuditService auditService;

	@Transactional(readOnly = true)
	public PtPriceResponse getPrice() {
		long accountId = CurrentUser.requireRole("PT").accountId();
		BigDecimal price = jdbc.query("SELECT price FROM pt_profile WHERE account_id = :id",
				new MapSqlParameterSource("id", accountId), (rs, row) -> rs.getBigDecimal("price"))
				.stream().findFirst().orElseThrow(() -> ApiException.notFound("Không tìm thấy hồ sơ PT."));
		return new PtPriceResponse(price);
	}

	@Transactional
	public PtPriceResponse updatePrice(UpdatePtPriceRequest request) {
		long accountId = CurrentUser.requireRole("PT").accountId();
		if (request == null || request.price() == null || request.price().signum() <= 0
				|| request.price().compareTo(new BigDecimal("9999999999.99")) > 0) {
			throw ApiException.badRequest("Giá một buổi tập phải lớn hơn 0 và không vượt quá 9.999.999.999,99 ₫.",
					Map.of("price", "Nhập giá hợp lệ."));
		}
		BigDecimal previous = jdbc.query("SELECT price FROM pt_profile WHERE account_id = :id",
				new MapSqlParameterSource("id", accountId), (rs, row) -> rs.getBigDecimal("price"))
				.stream().findFirst().orElseThrow(() -> ApiException.notFound("Không tìm thấy hồ sơ PT."));
		jdbc.update("UPDATE pt_profile SET price = :price WHERE account_id = :id",
				new MapSqlParameterSource().addValue("price", request.price()).addValue("id", accountId));
		auditService.logChange("pt_profile", accountId, AuditAction.UPDATE,
				Map.of("price", previous), Map.of("price", request.price()));
		return new PtPriceResponse(request.price());
	}
}
