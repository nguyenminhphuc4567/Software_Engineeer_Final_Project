# FitHub Center – Staff & Admin Frontend

## Chạy dự án
1. Giải nén toàn bộ ZIP.
2. Mở thư mục có `package.json` bằng VS Code.
3. Mở Terminal và chạy:
   ```bash
   npm install
   npm run dev
   ```
4. Mở URL Vite hiển thị trong Terminal.

## Tài khoản demo
| Actor | Email | Mật khẩu |
|---|---|---|
| Member | `member@test.com` | `Abc12345` |
| PT | `pt.nguyen@test.com` | `Abc12345` |
| Staff | `staff@fithub.vn` | `Staff12345` |
| Admin | `admin@fithub.vn` | `Admin12345` |

Tài khoản Staff demo thứ hai: `nam.staff@fithub.vn` / `Staff12345`.

## Các khu vực
- Member: `/plans`, `/member-dashboard`, `/pts`, `/booking`, `/my-bookings`.
- PT: `/pt/dashboard`, `/pt/bookings`, `/pt/schedule`.
- Staff: `/staff`.
- Admin: `/admin`.

## Phạm vi Admin được triển khai theo đặc tả đã có trong trao đổi
- Xem tổng quan tài khoản Staff.
- Tạo và cập nhật tài khoản Staff.
- Khóa / mở khóa tài khoản Staff.
- Gán quyền theo nhóm nghiệp vụ: Member, PT, Membership, Booking, Báo cáo.

Admin không quản lý trực tiếp Member/PT/Membership/Booking trong giao diện này; đó là nghiệp vụ vận hành của Staff.

## Lưu ý kỹ thuật
Đây là bản Frontend demo. Dữ liệu được lưu trong `localStorage`; đăng nhập và phân quyền mới là mô phỏng ở phía trình duyệt. Tài khoản Staff mới tạo dùng mật khẩu demo mặc định `Staff12345`. Khi triển khai thật, cần Backend/API, mã hóa mật khẩu, session/token an toàn và kiểm tra quyền tại server. Không dùng mật khẩu demo cho môi trường thật.
