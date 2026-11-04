package com.fitness.fitness_backend.controller;

import com.fitness.fitness_backend.dto.request.BookingRequest;
import com.fitness.fitness_backend.entity.Booking;
import com.fitness.fitness_backend.service.BookingService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/bookings")
@RequiredArgsConstructor
public class BookingController {

    private final BookingService bookingService;

    @PostMapping
    public ResponseEntity<Booking> createBooking(@RequestBody BookingRequest request) {
        // TODO: Bypass Security - Chờ tụi mày làm xong Auth sẽ thay bằng SecurityContextHolder
        Long mockMemberId = 1L; 
        
        Booking booking = bookingService.createBooking(request, mockMemberId);
        return ResponseEntity.ok(booking);
    }
}