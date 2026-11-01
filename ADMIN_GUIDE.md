# Hướng dẫn Admin FitHub – Nhân sự và tiền lương

## Đăng nhập demo
- Email: `admin@fithub.vn`
- Mật khẩu: `Admin12345`
- Sau khi đăng nhập, ứng dụng chuyển đến `/admin`.

## Các khu vực trong Admin
1. **Tổng quan:** số lượng nhân sự, nhân viên vận hành, huấn luyện viên PT, trạng thái làm việc và dự toán quỹ lương tháng.
2. **Danh sách nhân viên:** danh sách nhân viên vận hành Full-time, Part-time và Personal Trainer. Có tìm kiếm, lọc, thêm, sửa hồ sơ và cập nhật trạng thái.
3. **Lương & chấm công:** chọn kỳ lương theo tháng, nhập số giờ làm cho nhân viên vận hành hoặc số buổi dạy cho PT, lưu dữ liệu và xuất bảng lương CSV.
4. **Tài khoản Staff:** tạo tài khoản đăng nhập và cấp quyền truy cập các phân hệ Staff.

## Công thức tính lương trong bản demo
- Nhân viên Full-time: `Số giờ làm trong tháng × Mức lương/giờ`.
- Nhân viên Part-time: `Số giờ làm trong tháng × Mức lương/giờ`.
- Huấn luyện viên PT: `Lương cơ bản tháng + (Số buổi dạy trong tháng × Đơn giá/buổi)`.

Mức lương/giờ, lương cơ bản tháng và đơn giá/buổi được Admin chỉnh sửa tại **Danh sách nhân viên → Chỉnh sửa**. Số giờ và số buổi dạy được nhập tại **Lương & chấm công** theo từng tháng.

## Dữ liệu mẫu
Danh sách khởi tạo lấy từ hai tài khoản Staff demo và ba PT trong `mockPTs.js`. Các mức lương và số giờ/số buổi khởi tạo chỉ là số liệu minh họa để trình diễn chức năng, không phải mức lương chính thức của FitHub.

## Lưu trữ và giới hạn
- Dữ liệu được lưu trong `localStorage` thông qua `AppDataContext`.
- Dữ liệu chỉ tồn tại trong trình duyệt/máy đang chạy demo; chưa đồng bộ giữa nhiều máy hoặc người dùng.
- Chưa có Backend, cơ sở dữ liệu, phân quyền bảo mật phía máy chủ, bảng chấm công từ thiết bị, thuế, bảo hiểm, phụ cấp, khấu trừ hay quy trình duyệt lương.
- File xuất hiện tại là CSV UTF-8, Excel có thể mở được; chưa phải định dạng `.xlsx`.
