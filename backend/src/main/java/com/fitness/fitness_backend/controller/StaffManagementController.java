package com.fitness.fitness_backend.controller;

import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import com.fitness.fitness_backend.dto.request.*;
import com.fitness.fitness_backend.dto.response.StaffAccountDto;
import com.fitness.fitness_backend.service.StaffManagementService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/admin/staff")
@PreAuthorize("hasRole('ADMIN')")
@RequiredArgsConstructor
public class StaffManagementController {

    private final StaffManagementService staffManagementService;

    @GetMapping
    public ResponseEntity<List<StaffAccountDto>> getAllStaff() {
        return ResponseEntity.ok(staffManagementService.getAllStaff());
    }

    @PostMapping
    public ResponseEntity<StaffAccountDto> createStaff(@Valid @RequestBody CreateStaffRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(staffManagementService.createStaff(request));
    }

    @PutMapping("/{id}/status")
    public ResponseEntity<StaffAccountDto> updateStatus(
            @PathVariable Long id,
            @Valid @RequestBody UpdateStaffStatusRequest request) {
        return ResponseEntity.ok(staffManagementService.updateStatus(id, request));
    }

    @PutMapping("/{id}")
    public ResponseEntity<StaffAccountDto> updateStaff(
            @PathVariable Long id,
            @Valid @RequestBody UpdateStaffRequest request) {
        return ResponseEntity.ok(staffManagementService.updateStaff(id, request));
    }

    @PutMapping("/{id}/permissions")
    public ResponseEntity<StaffAccountDto> updatePermissions(
            @PathVariable Long id,
            @Valid @RequestBody UpdateStaffPermissionsRequest request) {
        return ResponseEntity.ok(staffManagementService.updatePermissions(id, request));
    }
}
