package com.fitness.fitness_backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import com.fitness.fitness_backend.dto.request.BatchBookingRequest;
import com.fitness.fitness_backend.entity.Booking;
import com.fitness.fitness_backend.entity.Membership;
import com.fitness.fitness_backend.entity.PtSchedule;
import com.fitness.fitness_backend.entity.User;
import com.fitness.fitness_backend.repository.BookingRepository;
import com.fitness.fitness_backend.repository.MembershipRepository;
import com.fitness.fitness_backend.repository.PtScheduleRepository;
import com.fitness.fitness_backend.repository.PtStatusRepository;
import com.fitness.fitness_backend.repository.UserRepository;

class BookingServiceTest {

	private final UserRepository users = mock(UserRepository.class);
	private final PtScheduleRepository schedules = mock(PtScheduleRepository.class);
	private final MembershipRepository memberships = mock(MembershipRepository.class);
	private final BookingRepository bookings = mock(BookingRepository.class);
	private final PtStatusRepository ptStatus = mock(PtStatusRepository.class);
	private final AuditService audit = mock(AuditService.class);
	private BookingService service;
	private User member;
	private User pt;
	private Membership membership;
	private PtSchedule slot;

	@BeforeEach
	void setUp() {
		service = new BookingService(users, schedules, memberships, bookings, ptStatus, audit);
		member = User.builder().id(10L).role("MEMBER").build();
		pt = User.builder().id(20L).role("PT").build();
		membership = Membership.builder().id(30L).memberId(10L).remainingSessions(3).build();
		slot = PtSchedule.builder().id(40L).pt(pt).workDate(LocalDate.now(PtSchedule.GYM_ZONE).plusDays(1))
				.startTime(LocalTime.of(10, 0)).endTime(LocalTime.of(10, 30)).build();
	}

	@Test
	void rejectsMissingRequestAndMember() {
		assertThrows(BookingException.class, () -> service.createBookings(null, 10L));
		assertThrows(BookingException.class, () -> service.createBookings(request(null, 30L, List.of(40L)), null));
		assertThrows(BookingException.class, () -> service.createBookings(request(null, 30L, List.of(40L)), 10L));
		when(users.findById(10L)).thenReturn(Optional.empty());
		assertThrows(BookingException.class, () -> service.createBookings(request(20L, 30L, List.of(40L)), 10L));
	}

	@Test
	void rejectsInactiveTrainerAndUnknownSlot() {
		when(users.findById(10L)).thenReturn(Optional.of(member));
		when(ptStatus.findActive(20L)).thenReturn(Optional.of(false));
		assertThrows(BookingException.class, () -> service.createBookings(request(20L, 30L, List.of(40L)), 10L));
		when(ptStatus.findActive(20L)).thenReturn(Optional.of(true));
		when(schedules.findAllByIdInAndPtIdForUpdate(List.of(40L), 20L)).thenReturn(List.of());
		assertThrows(BookingException.class, () -> service.createBookings(request(20L, 30L, List.of(40L)), 10L));
	}

	@Test
	void rejectsBlockedPastOrTakenSlot() {
		prepareMemberAndPt();
		slot.setBlocked(true);
		when(schedules.findAllByIdInAndPtIdForUpdate(List.of(40L), 20L)).thenReturn(List.of(slot));
		assertThrows(BookingException.class, () -> service.createBookings(request(20L, 30L, List.of(40L)), 10L));
		slot.setBlocked(false);
		slot.setWorkDate(LocalDate.now(PtSchedule.GYM_ZONE).minusDays(1));
		assertThrows(BookingException.class, () -> service.createBookings(request(20L, 30L, List.of(40L)), 10L));
		slot.setWorkDate(LocalDate.now(PtSchedule.GYM_ZONE).plusDays(1));
		when(bookings.findBookedScheduleIds(List.of(40L))).thenReturn(List.of(40L));
		assertThrows(BookingException.class, () -> service.createBookings(request(20L, 30L, List.of(40L)), 10L));
	}

	@Test
	void rejectsMembershipOwnershipAndInsufficientSessions() {
		prepareAvailableSlot();
		when(bookings.findActiveOverlappingByMember(any(), any(), any(), any())).thenReturn(List.of());
		when(memberships.findByIdForUpdate(30L)).thenReturn(Optional.empty());
		assertThrows(BookingException.class, () -> service.createBookings(request(20L, 30L, List.of(40L)), 10L));
		when(memberships.findByIdForUpdate(30L)).thenReturn(Optional.of(Membership.builder().id(30L).memberId(99L).remainingSessions(3).build()));
		assertThrows(BookingException.class, () -> service.createBookings(request(20L, 30L, List.of(40L)), 10L));
		when(memberships.findByIdForUpdate(30L)).thenReturn(Optional.of(Membership.builder().id(30L).memberId(10L).remainingSessions(0).build()));
		assertThrows(BookingException.class, () -> service.createBookings(request(20L, 30L, List.of(40L)), 10L));
	}

	@Test
	void createsBookingsAndDeductsMembershipSessionsOnce() {
		prepareAvailableSlot();
		when(bookings.findActiveOverlappingByMember(any(), any(), any(), any())).thenReturn(List.of());
		when(memberships.findByIdForUpdate(30L)).thenReturn(Optional.of(membership));
		when(memberships.save(any(Membership.class))).thenAnswer(invocation -> invocation.getArgument(0));
		when(bookings.saveAll(anyList())).thenAnswer(invocation -> invocation.getArgument(0));
		List<Booking> created = service.createBookings(request(20L, 30L, List.of(40L, 40L)), 10L);
		assertEquals(1, created.size());
		assertEquals(2, membership.getRemainingSessions());
		verify(memberships).save(membership);
		verify(bookings).saveAll(anyList());
	}

	@Test
	void rejectsOverlappingSlotsAndTooManySlots() {
		BatchBookingRequest tooMany = request(20L, 30L, List.of(1L, 2L, 3L, 4L, 5L, 6L, 7L, 8L, 9L));
		assertThrows(BookingException.class, () -> service.createBookings(tooMany, 10L));
		prepareMemberAndPt();
		PtSchedule second = PtSchedule.builder().id(41L).pt(pt).workDate(slot.getWorkDate())
				.startTime(LocalTime.of(10, 15)).endTime(LocalTime.of(10, 45)).build();
		when(schedules.findAllByIdInAndPtIdForUpdate(List.of(40L, 41L), 20L)).thenReturn(List.of(slot, second));
		assertThrows(BookingException.class, () -> service.createBookings(request(20L, 30L, List.of(40L, 41L)), 10L));
	}

	private void prepareMemberAndPt() {
		when(users.findById(10L)).thenReturn(Optional.of(member));
		when(ptStatus.findActive(20L)).thenReturn(Optional.of(true));
	}

	private void prepareAvailableSlot() {
		prepareMemberAndPt();
		when(schedules.findAllByIdInAndPtIdForUpdate(List.of(40L), 20L)).thenReturn(List.of(slot));
		when(bookings.findBookedScheduleIds(List.of(40L))).thenReturn(List.of());
	}

	private static BatchBookingRequest request(Long ptId, Long membershipId, List<Long> scheduleIds) {
		BatchBookingRequest request = new BatchBookingRequest();
		request.setPtId(ptId);
		request.setMembershipId(membershipId);
		request.setScheduleIds(scheduleIds);
		return request;
	}
}
