package com.fitness.fitness_backend.service;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

import java.time.*;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.*;
import org.mockito.junit.jupiter.MockitoExtension;

import com.fitness.fitness_backend.dto.request.BookingRequest;
import com.fitness.fitness_backend.entity.*;
import com.fitness.fitness_backend.repository.*;

@ExtendWith(MockitoExtension.class)
class BookingServiceTest {

    @Mock UserRepository userRepository;
    @Mock PtScheduleRepository ptScheduleRepository;
    @Mock MembershipRepository membershipRepository;
    @Mock BookingRepository bookingRepository;
    @Mock PtStatusRepository ptStatusRepository;
    @Mock AuditService auditService;
    @InjectMocks BookingService service;

    @Test
    void nullRequestIsRejected() {
        assertThatThrownBy(() -> service.createBooking(null, 1L))
                .isInstanceOf(BookingException.class);
    }

    @Test
    void slotAlreadyBookedIsRejectedAndNoSessionDeducted() {
        BookingRequest req = mock(BookingRequest.class);
        when(req.getScheduleId()).thenReturn(10L);
        when(req.getPtId()).thenReturn(2L);
        when(req.getMembershipId()).thenReturn(5L);

        PtSchedule slot = PtSchedule.builder().id(10L)
                .workDate(LocalDate.now(PtSchedule.GYM_ZONE).plusDays(1))
                .startTime(LocalTime.of(9, 0)).endTime(LocalTime.of(10, 0)).blocked(false).build();

        when(userRepository.findById(1L)).thenReturn(Optional.of(mock(User.class)));
        when(ptScheduleRepository.findByIdAndPtIdForUpdate(10L, 2L)).thenReturn(Optional.of(slot));
        when(ptStatusRepository.findActive(2L)).thenReturn(Optional.of(true));
        when(bookingRepository.existsBySchedule_IdAndStatusIn(eq(10L), any())).thenReturn(true);

        assertThatThrownBy(() -> service.createBooking(req, 1L)).isInstanceOf(BookingException.class);
        verify(membershipRepository, never()).save(any());
        verify(bookingRepository, never()).save(any());
    }
}