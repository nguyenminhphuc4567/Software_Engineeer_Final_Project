# FitHub – cập nhật Lịch sử mua hàng & quản lý chi tiêu

## Chức năng mới
- Member có mục **Lịch sử mua hàng** tại `/purchase-history`.
- Hiển thị giao dịch, trạng thái, phương thức, tổng chi tiêu đã thanh toán và số ngày Membership còn lại.
- Staff có tab **Khách hàng & chi tiêu** trong `/staff`.
- Staff xem được tổng chi tiêu từng Member, hạng Bronze/Silver/Gold/Platinum, Membership và thời hạn còn lại.
- Lọc theo hạng chi tiêu và xuất CSV để mở bằng Excel.
- Ngưỡng hạng khách hàng được cấu hình tại tab Khách hàng & chi tiêu.
- Chỉ giao dịch `PAID` được cộng vào tổng chi tiêu; `PENDING` và `REFUNDED` không được cộng.

## Cách chạy
Mở Terminal tại thư mục có `package.json`:
```bash
npm install
npm run dev
```

## Dữ liệu demo
Các giao dịch mẫu được khởi tạo trong `AppDataContext.js`. Dữ liệu ứng dụng được lưu ở localStorage với khóa `fithub_data_v1`.
Nếu trình duyệt đã có dữ liệu cũ, dữ liệu giao dịch mới sẽ được bổ sung khi khởi tạo; nếu không thấy dữ liệu mẫu mới, vào giao diện và bấm **Reset dữ liệu demo** ở Sidebar Member để khởi tạo lại dữ liệu demo (thao tác này sẽ reset dữ liệu demo đang lưu).

## Giới hạn
- Đây là Frontend demo sử dụng localStorage, chưa có cổng thanh toán/Backend/Database.
- Giao dịch mẫu chỉ để minh họa. Không được coi là lịch sử thanh toán thực tế.
- Staff chỉ truy cập được tab chi tiêu nếu tài khoản có quyền `members`.
- Dữ liệu tài chính cần được xác thực và phân quyền ở Backend trước khi triển khai thực tế.
