# Actor Staff – FitHub Center

Truy cập `/staff` bằng tài khoản Staff đang hoạt động. Demo:
- `staff@fithub.vn` / `Staff12345`
- `nam.staff@fithub.vn` / `Staff12345`

Các nhóm chức năng:
- Tổng quan: thống kê hội viên, PT chờ duyệt, Booking chờ xử lý.
- Member: tìm kiếm, thêm, sửa, khóa/mở khóa.
- PT: xem hồ sơ, duyệt, tạm ngưng/kích hoạt, cập nhật chuyên môn.
- Membership: thêm, sửa, kích hoạt/ngừng áp dụng gói.
- Booking: tìm kiếm, lọc trạng thái, xem và hủy Booking.
- Báo cáo: xuất CSV UTF-8 có thể mở bằng Excel (không phải định dạng XLSX).

Staff được hiển thị các nhóm chức năng theo quyền Admin đã cấp.

Lưu ý: dữ liệu lưu trong localStorage; chưa có Backend/Database. Reset dữ liệu demo có thể làm mất thay đổi. Hủy Booking chưa tự động hoàn lượt PT vì cần chốt chính sách trong SRS. Không dùng cơ chế đăng nhập/phân quyền demo thay cho bảo mật thực tế.
