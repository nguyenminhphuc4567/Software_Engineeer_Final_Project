package com.fitness.fitness_backend.dto.request;

import java.util.List;
import jakarta.validation.constraints.*;

public record CreateStaffRequest(
    @NotBlank(message = "Họ tên không được để trống")
    String fullName,

    @NotBlank(message = "Email không được để trống")
    @Email(message = "Email không đúng định dạng")
    String email,

    @NotBlank(message = "Số điện thoại không được để trống")
    String phone,

    @NotBlank(message = "Mật khẩu không được để trống")
    @Size(min = 8, message = "Mật khẩu phải từ 8 ký tự trở lên")
    String password,

    @NotBlank(message = "Chức danh không được để trống")
    String title,

    List<String> permissions
) {}
