# Thư mục `backend/db/`
`migration/` (schema) · `dev/` (dữ liệu mẫu) · `docker-compose.yml` · `.env.example`. Phần database + gói `sqlsafe` (ví dụ chống SQL injection).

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
./mvnw test      # kiểm tra ứng dụng khởi động, migration và SqlInjectionTest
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

## SQL injection là gì và cách chống

Code minh họa nằm ở `src/main/java/.../sqlsafe/` (không phụ thuộc entity nào):
`PtSearchRepository` (tìm PT, SQL động nhưng mọi giá trị đều là tham số bind),
`PtSort` (whitelist cột sắp xếp), `LikeEscaper` (thoát `% _ \`), `AccountLookupRepository` (tra cứu đăng nhập).
Test: `src/test/.../sqlsafe/SqlInjectionTest` (thử các payload `' OR '1'='1`, `'; DROP TABLE ...`, `UNION SELECT`).
Chạy: `./mvnw test` (cần database `fitness_test`, xem mục Test).


**SQL injection** là kiểu tấn công nhập một đoạn lệnh SQL vào ô nhập liệu (đăng nhập, tìm kiếm...).
Nếu code nối thẳng chuỗi đó vào câu truy vấn, database sẽ chạy đoạn lệnh này như một phần của câu lệnh.

### Ví dụ lỗi (nối chuỗi)
```java
String sql = "SELECT * FROM account WHERE email = '" + email + "' AND password = '" + pass + "'";
```
Nhập vào ô email: `' OR '1'='1' --` thì câu SQL thực tế thành:
```sql
SELECT * FROM account WHERE email = '' OR '1'='1' --' AND password = '...'
```
- `'1'='1'` luôn đúng nên khớp mọi tài khoản.
- `--` biến phần còn lại thành chú thích nên bỏ qua kiểm tra mật khẩu.

Hậu quả: đăng nhập không cần mật khẩu; hoặc `'; DROP TABLE account; --` để xóa bảng;
hoặc `UNION SELECT` để đọc dữ liệu người khác.

### Cách chống: câu lệnh tham số hóa
Tách câu SQL khỏi dữ liệu. Database nhận dữ liệu như một giá trị thuần, không bao giờ hiểu nó là lệnh.
```java
@Query("select a from Account a where a.email = :email")
Optional<Account> findByEmail(@Param("email") String email);
```
Khi đó `' OR '1'='1' --` chỉ là một email lạ, không khớp ai.

## Cấu hình môi trường

1. Chạy từ thư mục `backend/`: `cp .env.example .env`, điền `DB_PASSWORD` (và `APP_TOKEN_SECRET` nếu không dùng profile dev).
   `application.properties` tự đọc `.env` qua `spring.config.import`.
2. Biến môi trường thật của hệ điều hành hoặc container ghi đè giá trị trong `.env`.
3. Production: không bật profile `dev`; bắt buộc đặt `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `APP_TOKEN_SECRET`
   (`openssl rand -base64 48`) và `CORS_ALLOWED_ORIGINS`. Thiếu một biến bắt buộc thì app không khởi động.

| Biến | Bắt buộc | Mặc định | Ý nghĩa |
|---|---|---|---|
| `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` | có (dev có mặc định localhost) | không | Kết nối PostgreSQL |
| `DB_POOL_SIZE` | không | 20 | Số kết nối tối đa của pool |
| `APP_TOKEN_SECRET` | có (dev có mặc định) | không | Khóa ký token, từ 32 byte |
| `APP_ACCESS_TOKEN_TTL_SECONDS` | không | 3600 | Thời hạn access token (1 giờ) |
| `APP_REFRESH_TOKEN_TTL_SECONDS` | không | 604800 | Thời hạn refresh token (7 ngày) |
| `CORS_ALLOWED_ORIGINS` | production | localhost:5173 | Origin frontend, cách nhau bằng dấu phẩy |
| `spring.profiles.active` | không | không | `dev` bật seed và giá trị mặc định (viết đúng dạng này trong `.env`) |

### Quy tắc cho cả nhóm
1. **Không nối chuỗi** dữ liệu người dùng vào SQL. Luôn dùng tham số (`:email`, `?`).
2. **Tên cột/bảng và ORDER BY** không tham số hóa được, chỉ cho chọn trong danh sách cho phép (whitelist).
3. **Kiểm tra dữ liệu ở server** (NFR-13) và cấp cho user database quyền tối thiểu (không cho `DROP`, `ALTER`).
4. Không trả lỗi SQL thô cho client; ghi log nội bộ (NFR-12).
5. Spring Data JPA (`findByEmail`, `save`...) đã tham số hóa sẵn; chỉ cần cẩn thận khi tự viết SQL.

### JWT và giới hạn API

- `POST /api/auth/login` trả access token (1 giờ), refresh token (7 ngày) và thông tin người dùng.
- Khi API trả `401`, frontend gọi `POST /api/auth/refresh` với `{ "refreshToken": "..." }`, sau đó thử lại request một lần.
- API được giới hạn 50 request/phút trên mỗi tài khoản đã xác thực; đăng nhập vẫn có giới hạn riêng 5 lần sai/15 phút.
- Access token v1 cũ không còn hợp lệ sau khi nâng cấp; người dùng cần đăng nhập lại một lần.

### Phân trang

- `GET /api/pts` và `GET /api/plans` nhận `page` (bắt đầu từ 0), `size` (tối đa 20) và trả `{ items, totalItems, page, size, totalPages }`.
- Tìm kiếm, lọc và sắp xếp PT Membership được chạy ở backend trước khi phân trang.

### Kiểm tra

- Frontend: `npm run lint`, `npm run format:check`, `npm run build`.
- Backend: `./mvnw verify`; JaCoCo chặn verify nếu độ phủ instruction của `BookingService` thấp hơn 70%.
- Các bài test tích hợp đang dùng PostgreSQL riêng `fitness_test`; cần tạo DB test trước khi chạy toàn bộ test suite.

> Lưu ý: SQL injection là lỗi ở tầng code. Schema trong thư mục này (CHECK, khóa ngoại, `password_hash`,
> trigger chặn xóa) chỉ giảm thiệt hại, không thay thế việc tham số hóa truy vấn.
