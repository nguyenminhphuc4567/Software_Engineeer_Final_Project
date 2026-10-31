# Thư mục `backend/db/`
`migration/` (schema) · `dev/` (dữ liệu mẫu) · `docker-compose.yml` · `.env.example`. Chỉ có phần database, chưa có code Java chức năng.

# Database (PostgreSQL) – hướng dẫn

## Chạy nhanh
```bash
cd backend
docker compose -f db/docker-compose.yml up -d                      # PostgreSQL 16, DB "fitness"
./mvnw spring-boot:run -Dspring-boot.run.profiles=dev   # dev = thêm dữ liệu mẫu
```
Flyway tự chạy các file trong `backend/db/migration` (pom.xml đưa thư mục này vào classpath) khi khởi động.
Profile `dev` chạy thêm `backend/db/dev/V1000__dev_seed.sql` (tài khoản demo, 3 gói, 3 PT, lịch 14 ngày).
**Production không bật profile `dev`.**

Tài khoản demo (mật khẩu `Password1`): `admin@fithub.vn`, `staff@fithub.vn`,
`pt.nguyen@fithub.vn`, `pt.yen@fithub.vn`, `pt.bao@fithub.vn`, `member1@fithub.vn`, `member2@fithub.vn`.

> Đổi schema: **không sửa V1**, thêm file mới `V2__ten_thay_doi.sql`.

## Test
```bash
createdb -U postgres fitness_test
./mvnw test      # chỉ kiểm tra ứng dụng khởi động + migration chạy được
```

## Các bảng
`account` → `member_profile` / `pt_profile` · `membership_plan` → `member_membership` → `payment_invoice`
· `pt_schedule` → `booking` · `audit_log`.

| Quy tắc SRS | Thực thi ở CSDL |
|---|---|
| BR-01 một role | `CHECK role IN (...)` |
| BR-05 một slot không 2 booking active | partial UNIQUE `ux_booking_active_slot` |
| BR-13 Member không trùng giờ | partial UNIQUE `ux_booking_active_member_time` |
| BR-07 / PT là chủ slot | FK ghép `(schedule_id, pt_id)` |
| Membership thuộc đúng Member | FK ghép `(membership_id, member_id)` |
| NFR-10 không trừ âm lượt | `CHECK 0 <= remaining <= total` |
| NFR-11 audit | trigger `trg_audit_membership` (ghi actor, old, new JSONB) |
| FR-25 từ chối phải có lý do | `CHECK` |
| Không xóa cứng giao dịch | trigger chặn DELETE booking/membership/invoice |
| NFR-17 | chỉ có cột `password_hash` |

## Ghi chú thiết kế khác SRS
- `booking` có `id BIGINT` + `code` (BK-YYYYMMDD-NNN, UNIQUE) thay vì dùng mã làm PK.
- Bỏ cột `pt_schedule.is_available` (suy ra từ booking đang hoạt động, tránh dữ liệu lệch).
- Thêm `total_pt_sessions`, `featured`, `reviews_count`, `pt_message`, `refunded` vì frontend đang dùng.
- `specialties`/`benefits` là `text[]` (frontend hiển thị nhiều giá trị).
- Mỗi Member tối đa 1 membership `ACTIVE`.
