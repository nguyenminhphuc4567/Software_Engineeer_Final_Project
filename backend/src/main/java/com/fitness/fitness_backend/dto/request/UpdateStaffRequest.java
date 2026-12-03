package com.fitness.fitness_backend.dto.request;

import java.util.List;
import jakarta.validation.constraints.*;

public record UpdateStaffRequest(
    @NotBlank(message = "Họ tên không được để trống")
    @Size(max = 100, message = "Họ tên tối đa 100 ký tự")
    String fullName,

    @NotBlank(message = "Email không được để trống")
    @Email(message = "Email không đúng định dạng")
    String email,

    @NotBlank(message = "Số điện thoại không được để trống")
    @Size(max = 20, message = "Số điện thoại tối đa 20 ký tự")
    String phone,

    @NotBlank(message = "Chức danh không được để trống")
    @Size(max = 100, message = "Chức danh tối đa 100 ký tự")
    String title,

    List<String> permissions
) {}
