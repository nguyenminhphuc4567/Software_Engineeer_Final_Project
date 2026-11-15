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

-- account.id is GENERATED ALWAYS AS IDENTITY; let PostgreSQL assign IDs.
INSERT INTO account (email, phone, password_hash, role, status, created_at)
VALUES
    ('minhanh.tran@fithub.vn', '0904821903', '$2a$10$abcdefghijklmnopqrstuv', 'STAFF', 'ACTIVE', CURRENT_TIMESTAMP),
    ('thuha.pham@fithub.vn', '0982407519', '$2a$10$abcdefghijklmnopqrstuv', 'STAFF', 'ACTIVE', CURRENT_TIMESTAMP),
    ('thanhnam.vu@fithub.vn', '0902635804', '$2a$10$abcdefghijklmnopqrstuv', 'STAFF', 'LOCKED', CURRENT_TIMESTAMP)
ON CONFLICT (email) DO NOTHING;

INSERT INTO staff_profile (account_id, full_name, title, joined_date)
SELECT a.id, seed.full_name, seed.title, seed.joined_date::date
FROM (VALUES
    ('minhanh.tran@fithub.vn', 'Trần Minh Anh', 'Trưởng lễ tân', '2024-08-12'),
    ('thuha.pham@fithub.vn', 'Phạm Thu Hà', 'Chuyên viên gói tập', '2025-03-18'),
    ('thanhnam.vu@fithub.vn', 'Vũ Thành Nam', 'Nhân viên mới', '2026-02-14')
) AS seed(email, full_name, title, joined_date)
JOIN account a ON a.email = seed.email
WHERE a.role = 'STAFF'
ON CONFLICT (account_id) DO NOTHING;

INSERT INTO staff_permission (account_id, permission_code)
SELECT a.id, seed.permission_code
FROM (VALUES
    ('minhanh.tran@fithub.vn', 'members'),
    ('minhanh.tran@fithub.vn', 'bookings'),
    ('thuha.pham@fithub.vn', 'plans'),
    ('thuha.pham@fithub.vn', 'pts')
) AS seed(email, permission_code)
JOIN account a ON a.email = seed.email
WHERE a.role = 'STAFF'
ON CONFLICT DO NOTHING;
