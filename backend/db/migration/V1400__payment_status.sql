-- V1400: Thêm trạng thái thanh toán và hoàn tiền cho hóa đơn, nới lỏng trạng thái membership

-- 1. Thêm cột status và created_at cho payment_invoice
ALTER TABLE payment_invoice
    ADD COLUMN IF NOT EXISTS status VARCHAR(20) NOT NULL DEFAULT 'PAID',
    ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT now();

-- 2. Thêm ràng buộc kiểm tra status cho payment_invoice
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'ck_invoice_status'
    ) THEN
        ALTER TABLE payment_invoice
            ADD CONSTRAINT ck_invoice_status CHECK (status IN ('PENDING', 'PAID', 'FAILED', 'REFUNDED'));
    END IF;
END $$;

-- 3. Nới lỏng ràng buộc ck_mm_status của member_membership để cho phép 'PENDING'
ALTER TABLE member_membership DROP CONSTRAINT IF EXISTS ck_mm_status;
ALTER TABLE member_membership
    ADD CONSTRAINT ck_mm_status CHECK (status IN ('PENDING', 'ACTIVE', 'EXPIRED', 'CANCELLED'));

-- 4. Đồng bộ dữ liệu cũ: nếu paid_at NULL thì PENDING, có paid_at thì PAID
UPDATE payment_invoice
   SET status = CASE WHEN paid_at IS NOT NULL THEN 'PAID' ELSE 'PENDING' END
 WHERE status IS NULL OR status = 'PAID';
