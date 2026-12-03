package com.fitness.fitness_backend.service;

import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.fitness.fitness_backend.dto.request.*;
import com.fitness.fitness_backend.dto.response.StaffAccountDto;
import com.fitness.fitness_backend.entity.*;
import com.fitness.fitness_backend.exception.ApiException;
import com.fitness.fitness_backend.repository.*;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class StaffManagementService {

    private final UserRepository userRepository;
    private final StaffProfileRepository staffProfileRepository;
    private final StaffPermissionRepository staffPermissionRepository;
    private final PasswordEncoder passwordEncoder;

    @Transactional(readOnly = true)
    public List<StaffAccountDto> getAllStaff() {
        List<User> staffAccounts = userRepository.findAll().stream()
                .filter(u -> "STAFF".equalsIgnoreCase(u.getRole()))
                .collect(Collectors.toList());

        List<StaffAccountDto> result = new ArrayList<>();
        for (User u : staffAccounts) {
            StaffProfile profile = staffProfileRepository.findById(u.getId()).orElse(null);
            List<String> perms = staffPermissionRepository.findByAccountId(u.getId()).stream()
                    .map(StaffPermissionEntity::getPermissionCode)
                    .collect(Collectors.toList());

            result.add(new StaffAccountDto(
                    u.getId(),
                    profile != null ? profile.getFullName() : u.getEmail(),
                    u.getEmail(),
                    u.getPhone(),
                    profile != null ? profile.getTitle() : "Nhân viên",
                    u.getStatus(),
                    profile != null ? profile.getJoinedDate() : null,
                    perms
            ));
        }
        return result;
    }

    @Transactional
    public StaffAccountDto createStaff(CreateStaffRequest request) {
        if (userRepository.findAll().stream().anyMatch(u -> u.getEmail().equalsIgnoreCase(request.email()))) {
            throw ApiException.badRequest("Email đã tồn tại trong hệ thống", java.util.Map.of());
        }

        User account = User.builder()
                .email(request.email())
                .phone(request.phone())
                .passwordHash(passwordEncoder.encode(request.password()))
                .role("STAFF")
                .status("ACTIVE")
                .build();
        User savedAccount = userRepository.save(account);

        StaffProfile profile = StaffProfile.builder()
                .account(savedAccount)
                .fullName(request.fullName())
                .title(request.title())
                .build();
        staffProfileRepository.save(profile);

        List<String> perms = new ArrayList<>();
        if (request.permissions() != null) {
            for (String code : request.permissions()) {
                StaffPermissionEntity p = StaffPermissionEntity.builder()
                        .accountId(savedAccount.getId())
                        .permissionCode(code.toLowerCase().trim())
                        .build();
                staffPermissionRepository.save(p);
                perms.add(code.toLowerCase().trim());
            }
        }

        return new StaffAccountDto(
                savedAccount.getId(),
                profile.getFullName(),
                savedAccount.getEmail(),
                savedAccount.getPhone(),
                profile.getTitle(),
                savedAccount.getStatus(),
                profile.getJoinedDate(),
                perms
        );
    }

    @Transactional
    public StaffAccountDto updateStatus(Long staffId, UpdateStaffStatusRequest request) {
        User user = userRepository.findById(staffId)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy tài khoản nhân viên"));
        
        String newStatus = request.status().toUpperCase();
        if (!"ACTIVE".equals(newStatus) && !"LOCKED".equals(newStatus)) {
            throw ApiException.badRequest("Trạng thái chỉ có thể là ACTIVE hoặc LOCKED", java.util.Map.of());
        }
        
        user.setStatus(newStatus);
        userRepository.save(user);

        StaffProfile profile = staffProfileRepository.findById(staffId).orElse(null);
        List<String> perms = staffPermissionRepository.findByAccountId(staffId).stream()
                .map(StaffPermissionEntity::getPermissionCode)
                .collect(Collectors.toList());

        return new StaffAccountDto(
                user.getId(),
                profile != null ? profile.getFullName() : user.getEmail(),
                user.getEmail(),
                user.getPhone(),
                profile != null ? profile.getTitle() : "Nhân viên",
                user.getStatus(),
                profile != null ? profile.getJoinedDate() : null,
                perms
        );
    }

    @Transactional
    public StaffAccountDto updateStaff(Long staffId, UpdateStaffRequest request) {
        User user = userRepository.findById(staffId)
                .filter(u -> "STAFF".equalsIgnoreCase(u.getRole()))
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy tài khoản nhân viên"));

        String email = request.email().trim().toLowerCase();
        String phone = request.phone().trim();

        userRepository.findByEmail(email)
                .filter(other -> !other.getId().equals(staffId))
                .ifPresent(other -> {
                    throw ApiException.badRequest("Email đã tồn tại trong hệ thống",
                            java.util.Map.of("email", "Email đã được tài khoản khác sử dụng"));
                });
        userRepository.findByPhone(phone)
                .filter(other -> !other.getId().equals(staffId))
                .ifPresent(other -> {
                    throw ApiException.badRequest("Số điện thoại đã tồn tại trong hệ thống",
                            java.util.Map.of("phone", "Số điện thoại đã được tài khoản khác sử dụng"));
                });

        user.setEmail(email);
        user.setPhone(phone);
        userRepository.save(user);

        StaffProfile profile = staffProfileRepository.findById(staffId).orElse(null);
        if (profile == null) {
            profile = StaffProfile.builder()
                    .account(user)
                    .fullName(request.fullName().trim())
                    .title(request.title().trim())
                    .build();
        } else {
            profile.setFullName(request.fullName().trim());
            profile.setTitle(request.title().trim());
        }
        staffProfileRepository.save(profile);

        List<String> savedPerms;
        if (request.permissions() != null) {
            staffPermissionRepository.deleteByAccountId(staffId);
            savedPerms = new ArrayList<>();
            for (String code : request.permissions()) {
                String normalized = code.toLowerCase().trim();
                if (normalized.isEmpty() || savedPerms.contains(normalized)) continue;
                staffPermissionRepository.save(StaffPermissionEntity.builder()
                        .accountId(staffId)
                        .permissionCode(normalized)
                        .build());
                savedPerms.add(normalized);
            }
        } else {
            savedPerms = staffPermissionRepository.findByAccountId(staffId).stream()
                    .map(StaffPermissionEntity::getPermissionCode)
                    .collect(Collectors.toList());
        }

        return new StaffAccountDto(
                user.getId(),
                profile.getFullName(),
                user.getEmail(),
                user.getPhone(),
                profile.getTitle(),
                user.getStatus(),
                profile.getJoinedDate(),
                savedPerms
        );
    }

    @Transactional
    public StaffAccountDto updatePermissions(Long staffId, UpdateStaffPermissionsRequest request) {
        User user = userRepository.findById(staffId)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy tài khoản nhân viên"));

        staffPermissionRepository.deleteByAccountId(staffId);

        List<String> savedPerms = new ArrayList<>();
        if (request.permissions() != null) {
            for (String code : request.permissions()) {
                StaffPermissionEntity p = StaffPermissionEntity.builder()
                        .accountId(staffId)
                        .permissionCode(code.toLowerCase().trim())
                        .build();
                staffPermissionRepository.save(p);
                savedPerms.add(code.toLowerCase().trim());
            }
        }

        StaffProfile profile = staffProfileRepository.findById(staffId).orElse(null);
        return new StaffAccountDto(
                user.getId(),
                profile != null ? profile.getFullName() : user.getEmail(),
                user.getEmail(),
                user.getPhone(),
                profile != null ? profile.getTitle() : "Nhân viên",
                user.getStatus(),
                profile != null ? profile.getJoinedDate() : null,
                savedPerms
        );
    }
}
