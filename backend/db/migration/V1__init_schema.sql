-- =====================================================================
-- V1: Lược đồ chính (theo SRS mục 13.4, Bảng 37-39)
-- Mọi ràng buộc nghiệp vụ quan trọng đặt ở CSDL để code lỗi vẫn không
-- làm sai dữ liệu (BR-05, BR-13, NFR-10, NFR-11).
-- =====================================================================

-- ---------- account ----------
CREATE TABLE account (
    id             BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    email          VARCHAR(255) NOT NULL,
    phone          VARCHAR(20)  NOT NULL,
    password_hash  VARCHAR(255) NOT NULL,          -- bcrypt/argon2, KHÔNG lưu plain text (NFR-17)
    role           VARCHAR(20)  NOT NULL,          -- BR-01: mỗi tài khoản đúng một role
    status         VARCHAR(20)  NOT NULL DEFAULT 'ACTIVE',
    created_at     TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT ck_account_role   CHECK (role   IN ('MEMBER', 'PT', 'STAFF', 'ADMIN')),
    CONSTRAINT ck_account_status CHECK (status IN ('PENDING_VERIFICATION', 'ACTIVE', 'LOCKED')),
    CONSTRAINT ck_account_email  CHECK (email = lower(email) AND position('@' IN email) > 1)
);
CREATE UNIQUE INDEX ux_account_email ON account (email);
CREATE UNIQUE INDEX ux_account_phone ON account (phone);

-- ---------- member_profile (1:0..1 với account) ----------
CREATE TABLE member_profile (
    account_id  BIGINT PRIMARY KEY REFERENCES account (id) ON DELETE CASCADE,
    full_name   VARCHAR(120) NOT NULL,
    avatar      VARCHAR(500),
    dob         DATE,
    height_cm   NUMERIC(5,2),
    weight_kg   NUMERIC(5,2),
    CONSTRAINT ck_member_height CHECK (height_cm IS NULL OR height_cm > 0),
    CONSTRAINT ck_member_weight CHECK (weight_kg IS NULL OR weight_kg > 0),
    CONSTRAINT ck_member_dob    CHECK (dob IS NULL OR dob < CURRENT_DATE)
);

-- ---------- pt_profile (1:0..1 với account) ----------
CREATE TABLE pt_profile (
    account_id        BIGINT PRIMARY KEY REFERENCES account (id) ON DELETE CASCADE,
    full_name         VARCHAR(120) NOT NULL,
    avatar            VARCHAR(500),
    bio               TEXT,
    specialties       TEXT[]       NOT NULL DEFAULT '{}',   -- ví dụ {Gym,Strength}
    gender            VARCHAR(30),
    price             NUMERIC(12,2) NOT NULL,                -- giá / buổi
    rating            NUMERIC(3,2)  NOT NULL DEFAULT 0,
    reviews_count     INTEGER       NOT NULL DEFAULT 0,
    experience_years  SMALLINT      NOT NULL DEFAULT 0,
    is_active         BOOLEAN       NOT NULL DEFAULT TRUE,
    CONSTRAINT ck_pt_price   CHECK (price >= 0),
    CONSTRAINT ck_pt_rating  CHECK (rating BETWEEN 0 AND 5),
    CONSTRAINT ck_pt_reviews CHECK (reviews_count >= 0),
    CONSTRAINT ck_pt_exp     CHECK (experience_years >= 0),
    CONSTRAINT ck_pt_gender  CHECK (gender IS NULL OR gender IN ('MALE', 'FEMALE', 'OTHER'))
);
CREATE INDEX ix_pt_active_price ON pt_profile (is_active, price);
CREATE INDEX ix_pt_specialties  ON pt_profile USING GIN (specialties);

-- ---------- membership_plan ----------
CREATE TABLE membership_plan (
    id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name          VARCHAR(120)  NOT NULL,
    price         NUMERIC(12,2) NOT NULL,
    duration_days INTEGER       NOT NULL,
    pt_sessions   INTEGER       NOT NULL,
    benefits      TEXT[]        NOT NULL DEFAULT '{}',
    terms         TEXT,
    featured      BOOLEAN       NOT NULL DEFAULT FALSE,
    is_active     BOOLEAN       NOT NULL DEFAULT TRUE,
    CONSTRAINT ck_plan_price    CHECK (price >= 0),
    CONSTRAINT ck_plan_duration CHECK (duration_days > 0),
    CONSTRAINT ck_plan_sessions CHECK (pt_sessions >= 0)
);

-- ---------- member_membership ----------
CREATE TABLE member_membership (
    id                    BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    member_id             BIGINT      NOT NULL REFERENCES member_profile (account_id),
    plan_id               BIGINT      NOT NULL REFERENCES membership_plan (id),
    start_date            DATE        NOT NULL,
    end_date              DATE        NOT NULL,
    total_pt_sessions     INTEGER     NOT NULL,   -- chụp từ gói lúc đăng ký
    remaining_pt_sessions INTEGER     NOT NULL,
    status                VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    created_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT ck_mm_status    CHECK (status IN ('ACTIVE', 'EXPIRED', 'CANCELLED')),
    CONSTRAINT ck_mm_dates     CHECK (end_date >= start_date),
    CONSTRAINT ck_mm_remaining CHECK (remaining_pt_sessions >= 0 AND remaining_pt_sessions <= total_pt_sessions),
    CONSTRAINT ux_mm_id_member UNIQUE (id, member_id)       -- để booking tham chiếu composite
);
CREATE INDEX ix_mm_member_status ON member_membership (member_id, status);
CREATE INDEX ix_mm_plan          ON member_membership (plan_id);
-- Mỗi Member chỉ có tối đa 1 membership ACTIVE tại một thời điểm
CREATE UNIQUE INDEX ux_mm_one_active_per_member ON member_membership (member_id) WHERE status = 'ACTIVE';

-- ---------- payment_invoice (ghi thủ công/giả lập ở v1) ----------
CREATE TABLE payment_invoice (
    id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    membership_id BIGINT        NOT NULL REFERENCES member_membership (id),
    amount        NUMERIC(12,2) NOT NULL,          -- NUMERIC, không dùng float
    method        VARCHAR(30)   NOT NULL DEFAULT 'CASH',
    paid_at       TIMESTAMPTZ,
    CONSTRAINT ck_invoice_amount CHECK (amount >= 0),
    CONSTRAINT ck_invoice_method CHECK (method IN ('CASH', 'TRANSFER', 'SIMULATED'))
);
CREATE INDEX ix_invoice_membership ON payment_invoice (membership_id);

-- ---------- pt_schedule ----------
CREATE TABLE pt_schedule (
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    pt_id       BIGINT  NOT NULL REFERENCES pt_profile (account_id),
    work_date   DATE    NOT NULL,
    start_time  TIME    NOT NULL,
    end_time    TIME    NOT NULL,
    is_blocked  BOOLEAN NOT NULL DEFAULT FALSE,    -- PT đóng slot. "Đã đặt" suy ra từ booking, không lưu trùng
    CONSTRAINT ck_schedule_time    CHECK (start_time < end_time),
    CONSTRAINT ux_schedule_slot    UNIQUE (pt_id, work_date, start_time),
    CONSTRAINT ux_schedule_id_pt   UNIQUE (id, pt_id)       -- để booking tham chiếu composite
);
CREATE INDEX ix_schedule_pt_date ON pt_schedule (pt_id, work_date);

-- ---------- booking ----------
CREATE SEQUENCE booking_code_seq;

CREATE TABLE booking (
    id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    -- Mã hiển thị BK-YYYYMMDD-NNN (FR-20)
    code          VARCHAR(24) NOT NULL DEFAULT
                  ('BK-' || to_char(now(), 'YYYYMMDD') || '-' || lpad(nextval('booking_code_seq')::text, 3, '0')),
    member_id     BIGINT      NOT NULL REFERENCES member_profile (account_id),
    pt_id         BIGINT      NOT NULL REFERENCES pt_profile (account_id),
    schedule_id   BIGINT      NOT NULL,
    membership_id BIGINT      NOT NULL,
    start_at      TIMESTAMPTZ NOT NULL,            -- chụp tại lúc đặt
    end_at        TIMESTAMPTZ NOT NULL,
    note          VARCHAR(500),
    pt_message    VARCHAR(500),                    -- lời nhắn PT khi xác nhận
    reject_reason VARCHAR(500),
    cancel_reason VARCHAR(500),
    refunded      BOOLEAN     NOT NULL DEFAULT FALSE,
    status        VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT ux_booking_code UNIQUE (code),
    CONSTRAINT ck_booking_status CHECK (status IN ('PENDING', 'CONFIRMED', 'REJECTED', 'CANCELLED', 'COMPLETED')),
    CONSTRAINT ck_booking_time   CHECK (end_at > start_at),
    -- PT của booking phải đúng là chủ slot; membership phải đúng của member
    CONSTRAINT fk_booking_schedule   FOREIGN KEY (schedule_id, pt_id)
        REFERENCES pt_schedule (id, pt_id),
    CONSTRAINT fk_booking_membership FOREIGN KEY (membership_id, member_id)
        REFERENCES member_membership (id, member_id),
    -- Từ chối phải có lý do (FR-25)
    CONSTRAINT ck_booking_reject_reason CHECK (status <> 'REJECTED' OR reject_reason IS NOT NULL)
);
CREATE INDEX ix_booking_member ON booking (member_id, start_at DESC);
CREATE INDEX ix_booking_pt     ON booking (pt_id, start_at DESC);
CREATE INDEX ix_booking_status ON booking (status);

-- BR-05: một slot không có 2 booking đang hoạt động
CREATE UNIQUE INDEX ux_booking_active_slot
    ON booking (schedule_id) WHERE status IN ('PENDING', 'CONFIRMED');
-- BR-13: một Member không có 2 booking đang hoạt động cùng giờ bắt đầu
CREATE UNIQUE INDEX ux_booking_active_member_time
    ON booking (member_id, start_at) WHERE status IN ('PENDING', 'CONFIRMED');

-- ---------- audit_log (NFR-11) ----------
CREATE TABLE audit_log (
    id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    actor_id   BIGINT REFERENCES account (id) ON DELETE SET NULL,
    entity     VARCHAR(50) NOT NULL,
    entity_id  VARCHAR(64) NOT NULL,
    action     VARCHAR(50) NOT NULL,
    old_value  JSONB,
    new_value  JSONB,
    at         TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX ix_audit_entity ON audit_log (entity, entity_id, at DESC);

-- Trigger tự ghi audit khi membership thay đổi. Service đặt người thao tác bằng:
--   SELECT set_config('app.actor_id', '<account id>', true);   -- trong cùng transaction
CREATE FUNCTION fn_audit_membership() RETURNS trigger AS $$
DECLARE
    v_actor BIGINT := NULLIF(current_setting('app.actor_id', true), '')::BIGINT;
BEGIN
    IF TG_OP = 'INSERT' THEN
        INSERT INTO audit_log (actor_id, entity, entity_id, action, new_value)
        VALUES (v_actor, 'member_membership', NEW.id::text, 'CREATE', to_jsonb(NEW));
    ELSIF TG_OP = 'UPDATE' AND to_jsonb(OLD) IS DISTINCT FROM to_jsonb(NEW) THEN
        INSERT INTO audit_log (actor_id, entity, entity_id, action, old_value, new_value)
        VALUES (v_actor, 'member_membership', NEW.id::text, 'UPDATE', to_jsonb(OLD), to_jsonb(NEW));
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_audit_membership
    AFTER INSERT OR UPDATE ON member_membership
    FOR EACH ROW EXECUTE FUNCTION fn_audit_membership();

-- Dữ liệu đã phát sinh giao dịch không được xóa cứng (mục 13.4.3)
CREATE FUNCTION fn_block_delete() RETURNS trigger AS $$
BEGIN
    RAISE EXCEPTION 'Không được xóa cứng bảng %, hãy chuyển trạng thái', TG_TABLE_NAME;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_no_delete_booking    BEFORE DELETE ON booking           FOR EACH ROW EXECUTE FUNCTION fn_block_delete();
CREATE TRIGGER trg_no_delete_membership BEFORE DELETE ON member_membership FOR EACH ROW EXECUTE FUNCTION fn_block_delete();
CREATE TRIGGER trg_no_delete_invoice    BEFORE DELETE ON payment_invoice   FOR EACH ROW EXECUTE FUNCTION fn_block_delete();
