-- V1800: Cho phép Admin xóa hội viên.
-- Hội viên chưa phát sinh giao dịch sẽ bị xóa hẳn. Hội viên đã có gói tập/booking/hóa đơn
-- không được xóa cứng (mục 13.4.3), nên tài khoản được chuyển sang trạng thái DELETED,
-- ẩn khỏi danh sách và không đăng nhập được nữa; lịch sử giao dịch vẫn được giữ lại.
ALTER TABLE account DROP CONSTRAINT IF EXISTS ck_account_status;
ALTER TABLE account ADD CONSTRAINT ck_account_status
    CHECK (status IN ('PENDING_VERIFICATION', 'ACTIVE', 'LOCKED', 'DELETED'));
