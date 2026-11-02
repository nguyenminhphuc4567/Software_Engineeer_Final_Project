package com.fitness.fitness_backend.sqlsafe;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.math.BigDecimal;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;


class SqlInjectionTest extends AbstractDatabaseTest {

	@Autowired
	PtSearchRepository search;
	@Autowired
	AccountLookupRepository accounts;
	@Autowired
	JdbcTemplate jdbc;

	private long ptCount() {
		return jdbc.queryForObject("select count(*) from pt_profile", Long.class);
	}

	private static PtSearchCriteria byKeyword(String k) {
		return new PtSearchCriteria(k, null, null, null, true, 0, 20);
	}

	@Test
	void normalSearchStillWorks() {
		List<PtSummary> r = search.search(byKeyword("nguyên"));
		assertThat(r).extracting(PtSummary::fullName).contains("Nguyễn Chí Nguyên");
	}

	@ParameterizedTest
	@ValueSource(strings = {
			"' OR '1'='1",
			"' OR 1=1 --",
			"x'; DROP TABLE pt_profile; --",
			"'; DELETE FROM account; --",
			"\" OR \"\"=\"",
			"' UNION SELECT account_id, email, null, null, null, null, 0, 0, 0, 0 FROM pt_profile --"
	})
	void injectionPayloadInKeywordIsTreatedAsPlainText(String payload) {
		long before = ptCount();
		List<PtSummary> r = search.search(byKeyword(payload));

		assertThat(r).isEmpty();            // không khớp tên PT nào -> không rò rỉ "tất cả"
		assertThat(ptCount()).isEqualTo(before); // bảng vẫn còn nguyên
	}

	@Test
	void injectionPayloadInSpecialtyIsTreatedAsPlainText() {
		var c = new PtSearchCriteria(null, "Gym' OR '1'='1", null, null, true, 0, 20);
		assertThat(search.search(c)).isEmpty();
	}

	@Test
	void likeWildcardsAreEscaped() {
		// "%" không được hiểu là "khớp mọi thứ"
		assertThat(search.search(byKeyword("%"))).isEmpty();
		assertThat(search.search(byKeyword("_"))).isEmpty();
		assertThat(LikeEscaper.contains("50%_off\\")).isEqualTo("%50\\%\\_off\\\\%");
	}

	@Test
	void sortIsWhitelistedNotInjectable() {
		assertThat(PtSort.parse("price")).isEqualTo(PtSort.PRICE);
		assertThatThrownBy(() -> PtSort.parse("price; DROP TABLE account; --"))
				.isInstanceOf(IllegalArgumentException.class);
		assertThatThrownBy(() -> PtSort.parse("(select 1)"))
				.isInstanceOf(IllegalArgumentException.class);
	}

	@Test
	void sortAndPriceFilterWork() {
		var c = new PtSearchCriteria(null, null, new BigDecimal("350000"), PtSort.PRICE, true, 0, 20);
		List<PtSummary> r = search.search(c);
		assertThat(r).isNotEmpty();
		assertThat(r).allMatch(p -> p.price().compareTo(new BigDecimal("350000")) <= 0);
		assertThat(r).isSortedAccordingTo((a, b) -> a.price().compareTo(b.price()));
	}

	@Test
	void pageSizeIsClamped() {
		assertThat(new PtSearchCriteria(null, null, null, null, true, -5, 100000).size())
				.isEqualTo(PtSearchCriteria.MAX_PAGE_SIZE);
		assertThat(new PtSearchCriteria(null, null, null, null, true, -5, 0).page()).isZero();
	}

	@ParameterizedTest
	@ValueSource(strings = { "x' OR '1'='1", "admin@fithub.vn' --", "'; DROP TABLE account; --" })
	void loginLookupCannotBeBypassed(String payload) {
		assertThat(accounts.findIdByEmailOrPhone(payload)).isEmpty();
		assertThat(accounts.findIdByEmailOrPhone("admin@fithub.vn")).isPresent();
	}
}
