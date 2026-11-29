package com.fitness.fitness_backend.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.fitness.fitness_backend.dto.request.BatchBookingRequest;
import com.fitness.fitness_backend.dto.request.BookingRequest;
import com.fitness.fitness_backend.dto.request.PtBookingDecisionRequest;
import com.fitness.fitness_backend.dto.response.BookingDetailsDto;
import com.fitness.fitness_backend.dto.response.CancelBookingResponse;
import com.fitness.fitness_backend.entity.Booking;
import com.fitness.fitness_backend.repository.BookingViewRepository;
import com.fitness.fitness_backend.security.CurrentUser;
import com.fitness.fitness_backend.service.BookingService;
import com.fitness.fitness_backend.service.MemberBookingService;
import com.fitness.fitness_backend.service.PtBookingService;

@RestController
@RequestMapping("/api/bookings")
public class BookingController {
	private final BookingService bookingService;
	private final MemberBookingService memberBookingService;
	private final BookingViewRepository views;
	private final PtBookingService ptBookingService;

	public BookingController(BookingService bookingService, MemberBookingService memberBookingService,
			BookingViewRepository views, PtBookingService ptBookingService) {
		this.bookingService = bookingService;
		this.memberBookingService = memberBookingService;
		this.views = views;
		this.ptBookingService = ptBookingService;
	}

	@GetMapping
	public List<BookingDetailsDto> listMine() {
		return views.findForMember(CurrentUser.requireRole("MEMBER").accountId());
	}

	@GetMapping("/pt")
	public List<BookingDetailsDto> listForPt() {
		return views.findForPt(CurrentUser.requireRole("PT").accountId());
	}

	@PostMapping
	public ResponseEntity<BookingDetailsDto> createBooking(@RequestBody BookingRequest request) {
		long memberId = CurrentUser.requireRole("MEMBER").accountId();
		var created = bookingService.createBooking(request, memberId);
		return ResponseEntity.status(HttpStatus.CREATED).body(views.findById(created.getId()).orElseThrow());
	}

	/** Đặt nhiều khung giờ cùng lúc với cùng một PT và một gói tập. */
	@PostMapping("/batch")
	public ResponseEntity<List<BookingDetailsDto>> createBookings(@RequestBody BatchBookingRequest request) {
		long memberId = CurrentUser.requireRole("MEMBER").accountId();
		List<Booking> created = bookingService.createBookings(request, memberId);
		List<BookingDetailsDto> dtos = created.stream()
				.map(b -> views.findById(b.getId()).orElseThrow())
				.toList();
		return ResponseEntity.status(HttpStatus.CREATED).body(dtos);
	}

	@DeleteMapping("/{bookingId}")
	public CancelBookingResponse cancelMine(@PathVariable long bookingId) {
		return memberBookingService.cancel(bookingId, CurrentUser.requireRole("MEMBER").accountId());
	}

	@PostMapping("/{bookingId}/confirm")
	public ResponseEntity<BookingDetailsDto> confirm(@PathVariable long bookingId,
			@RequestBody(required = false) PtBookingDecisionRequest request) {
		ptBookingService.confirm(bookingId, CurrentUser.requireRole("PT").accountId(), request);
		return ResponseEntity.ok(views.findById(bookingId).orElseThrow());
	}

	@PostMapping("/{bookingId}/reject")
	public ResponseEntity<BookingDetailsDto> reject(@PathVariable long bookingId,
			@RequestBody(required = false) PtBookingDecisionRequest request) {
		ptBookingService.reject(bookingId, CurrentUser.requireRole("PT").accountId(), request);
		return ResponseEntity.ok(views.findById(bookingId).orElseThrow());
	}

	@PostMapping("/{bookingId}/complete")
	public ResponseEntity<BookingDetailsDto> complete(@PathVariable long bookingId) {
		ptBookingService.complete(bookingId, CurrentUser.requireRole("PT").accountId());
		return ResponseEntity.ok(views.findById(bookingId).orElseThrow());
	}
}
