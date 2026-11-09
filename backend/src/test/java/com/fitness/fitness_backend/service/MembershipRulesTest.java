package com.fitness.fitness_backend.service;

import static org.assertj.core.api.Assertions.assertThat;
import java.time.LocalDate;
import org.junit.jupiter.api.Test;

class MembershipRulesTest {

    private static final LocalDate TODAY = LocalDate.of(2026, 11, 9);

    @Test
    void cancelledStaysCancelled() {
        assertThat(MembershipRules.effectiveStatus("CANCELLED", TODAY.plusDays(30), TODAY))
                .isEqualTo(MembershipRules.CANCELLED);
    }

    @Test
    void activeButPastEndDateIsExpired() {
        assertThat(MembershipRules.effectiveStatus("ACTIVE", TODAY.minusDays(1), TODAY))
                .isEqualTo(MembershipRules.EXPIRED);
    }

    @Test
    void endDateIsTodayStillActive() { // biên: hết hạn vào chính hôm nay vẫn còn hiệu lực
        assertThat(MembershipRules.effectiveStatus("ACTIVE", TODAY, TODAY))
                .isEqualTo(MembershipRules.ACTIVE);
    }

    @Test
    void eligibleReturnsNull() {
        assertThat(MembershipRules.ineligibleReason("ACTIVE", TODAY.minusDays(5), TODAY.plusDays(5), 3, TODAY)).isNull();
    }

    @Test
    void notActiveIsRejected() {
        assertThat(MembershipRules.ineligibleReason("EXPIRED", TODAY.minusDays(5), TODAY.plusDays(5), 3, TODAY))
                .isEqualTo(MembershipRules.MSG_NOT_EFFECTIVE);
    }

    @Test
    void bookingAfterEndDateIsRejected() {
        assertThat(MembershipRules.ineligibleReason("ACTIVE", TODAY.minusDays(5), TODAY, 3, TODAY.plusDays(1)))
                .isEqualTo(MembershipRules.MSG_NOT_EFFECTIVE);
    }

    @Test
    void bookingBeforeStartDateIsRejected() {
        assertThat(MembershipRules.ineligibleReason("ACTIVE", TODAY.plusDays(2), TODAY.plusDays(30), 3, TODAY))
                .isEqualTo(MembershipRules.MSG_NOT_STARTED);
    }

    @Test
    void noRemainingSessionsIsRejected() {
        assertThat(MembershipRules.ineligibleReason("ACTIVE", TODAY.minusDays(5), TODAY.plusDays(5), 0, TODAY))
                .isEqualTo(MembershipRules.MSG_NO_SESSIONS);
    }
}