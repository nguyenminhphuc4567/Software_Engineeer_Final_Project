package com.fitness.fitness_backend.entity;

public enum PermissionType {
    MEMBERS("members", "Quản lý hội viên"),
    PTS("pts", "Quản lý huấn luyện viên"),
    PLANS("plans", "Quản lý gói tập"),
    BOOKINGS("bookings", "Quản lý lịch tập"),
    REPORTS("reports", "Báo cáo doanh thu"),
    PAYROLL("payroll", "Chấm công & lương");

    private final String code;
    private final String description;

    PermissionType(String code, String description) {
        this.code = code;
        this.description = description;
    }

    public String getCode() {
        return code;
    }

    public String getDescription() {
        return description;
    }

    public static PermissionType fromCode(String code) {
        for (PermissionType type : values()) {
            if (type.code.equalsIgnoreCase(code)) {
                return type;
            }
        }
        throw new IllegalArgumentException("Quyền hạn không hợp lệ: " + code);
    }
}
