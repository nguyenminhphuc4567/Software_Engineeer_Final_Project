-- =====================================================================
-- V1100: hóa đơn ghi lại gói đã mua (snapshot).
-- Lý do: khi Member gia hạn cộng dồn, member_membership.plan_id đổi sang gói mới;
-- nếu hóa đơn chỉ suy ra tên gói qua membership thì các hóa đơn cũ sẽ hiện sai tên gói.
-- =====================================================================
ALTER TABLE payment_invoice ADD COLUMN plan_id BIGINT;

UPDATE payment_invoice i
   SET plan_id = mm.plan_id
  FROM member_membership mm
 WHERE mm.id = i.membership_id;

ALTER TABLE payment_invoice ALTER COLUMN plan_id SET NOT NULL;
ALTER TABLE payment_invoice ADD CONSTRAINT fk_invoice_plan FOREIGN KEY (plan_id) REFERENCES membership_plan (id);
CREATE INDEX ix_invoice_plan ON payment_invoice (plan_id);
