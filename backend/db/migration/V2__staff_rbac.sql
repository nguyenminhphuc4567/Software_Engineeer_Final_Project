-- Migration V2: Bổ sung quản lý hồ sơ nhân viên và phân quyền RBAC
CREATE TABLE IF NOT EXISTS staff_profile (
    account_id BIGINT PRIMARY KEY REFERENCES account(id) ON DELETE CASCADE,
    full_name VARCHAR(100) NOT NULL,
    title VARCHAR(100) NOT NULL,
    joined_date DATE NOT NULL DEFAULT CURRENT_DATE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS staff_permission (
    id BIGSERIAL PRIMARY KEY,
    account_id BIGINT NOT NULL REFERENCES account(id) ON DELETE CASCADE,
    permission_code VARCHAR(50) NOT NULL,
    granted_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_staff_permission UNIQUE(account_id, permission_code)
);

CREATE INDEX IF NOT EXISTS idx_staff_permission_account ON staff_permission(account_id);

-- Dữ liệu mẫu khởi tạo
INSERT INTO account (id, email, phone, password_hash, role, status, created_at)
VALUES 
    (101, 'minhanh.tran@fithub.vn', '0904821903', '$2a$10$abcdefghijklmnopqrstuv', 'STAFF', 'ACTIVE', CURRENT_TIMESTAMP),
    (102, 'thuha.pham@fithub.vn', '0982407519', '$2a$10$abcdefghijklmnopqrstuv', 'STAFF', 'ACTIVE', CURRENT_TIMESTAMP),
    (103, 'thanhnam.vu@fithub.vn', '0902635804', '$2a$10$abcdefghijklmnopqrstuv', 'STAFF', 'LOCKED', CURRENT_TIMESTAMP)
ON CONFLICT (id) DO NOTHING;

INSERT INTO staff_profile (account_id, full_name, title, joined_date)
VALUES
    (101, 'Trần Minh Anh', 'Trưởng lễ tân', '2024-08-12'),
    (102, 'Phạm Thu Hà', 'Chuyên viên gói tập', '2025-03-18'),
    (103, 'Vũ Thành Nam', 'Nhân viên mới', '2026-02-14')
ON CONFLICT (account_id) DO NOTHING;

INSERT INTO staff_permission (account_id, permission_code)
VALUES
    (101, 'members'),
    (101, 'bookings'),
    (102, 'plans'),
    (102, 'pts')
ON CONFLICT DO NOTHING;
