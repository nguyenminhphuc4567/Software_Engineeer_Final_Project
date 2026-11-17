-- =====================================================================
-- Migration V1300: Khung chat phản ánh dịch vụ phòng tập (Hội viên / PT ↔ Staff)
-- =====================================================================

CREATE TABLE IF NOT EXISTS feedback_message (
    id BIGSERIAL PRIMARY KEY,
    thread_account_id BIGINT NOT NULL REFERENCES account(id) ON DELETE CASCADE,
    thread_role VARCHAR(20) NOT NULL,
    sender_account_id BIGINT NOT NULL REFERENCES account(id) ON DELETE CASCADE,
    sender_role VARCHAR(20) NOT NULL,
    sender_name VARCHAR(120) NOT NULL,
    content TEXT NOT NULL,
    is_staff_reply BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_feedback_thread ON feedback_message(thread_account_id, thread_role);
CREATE INDEX IF NOT EXISTS idx_feedback_created_at ON feedback_message(created_at);
