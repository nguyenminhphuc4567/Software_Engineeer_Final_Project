-- Migration V1200: Bổ sung hồ sơ nhân sự (Staff/PT) và bảng tính lương (Payroll)
CREATE TABLE IF NOT EXISTS employee_profile (
    account_id BIGINT PRIMARY KEY REFERENCES account(id) ON DELETE CASCADE,
    employee_type VARCHAR(20) NOT NULL,
    employment_type VARCHAR(30) NOT NULL DEFAULT 'FULL_TIME',
    position VARCHAR(100) NOT NULL,
    base_salary NUMERIC(12,2) NOT NULL DEFAULT 0,
    hourly_rate NUMERIC(12,2) NOT NULL DEFAULT 0,
    show_rate NUMERIC(12,2) NOT NULL DEFAULT 0,
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS payroll_record (
    id BIGSERIAL PRIMARY KEY,
    account_id BIGINT NOT NULL REFERENCES account(id) ON DELETE CASCADE,
    month VARCHAR(7) NOT NULL,
    hours_worked NUMERIC(6,2) DEFAULT 0,
    shows_taught INTEGER DEFAULT 0,
    base_salary NUMERIC(12,2) NOT NULL DEFAULT 0,
    bonus NUMERIC(12,2) DEFAULT 0,
    deductions NUMERIC(12,2) DEFAULT 0,
    net_salary NUMERIC(12,2) NOT NULL DEFAULT 0,
    status VARCHAR(20) NOT NULL DEFAULT 'FINALIZED',
    paid_at TIMESTAMPTZ,
    note TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_payroll_account_month UNIQUE (account_id, month)
);

-- Nạp sẵn dữ liệu mẫu cho các tài khoản STAFF và PT
INSERT INTO employee_profile (account_id, employee_type, employment_type, position, base_salary, hourly_rate, show_rate, status)
SELECT a.id, 
       a.role, 
       CASE WHEN a.role = 'PT' THEN 'TRAINER' ELSE 'FULL_TIME' END,
       CASE WHEN a.role = 'PT' THEN 'Huấn luyện viên cá nhân' ELSE 'Nhân viên vận hành' END,
       CASE WHEN a.role = 'PT' THEN 5000000 ELSE 9000000 END,
       40000,
       180000,
       'ACTIVE'
FROM account a
WHERE a.role IN ('STAFF', 'PT')
ON CONFLICT (account_id) DO NOTHING;
