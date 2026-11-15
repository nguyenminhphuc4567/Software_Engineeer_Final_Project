export const PERMISSION_CATALOG = [
  { id: 'members', label: 'Quản lý hội viên', detail: 'Thêm, sửa và tra cứu hồ sơ hội viên' },
  { id: 'pts', label: 'Quản lý huấn luyện viên', detail: 'Duyệt hồ sơ và thay đổi trạng thái PT' },
  { id: 'plans', label: 'Quản lý gói tập', detail: 'Tạo gói tập, đóng hoặc mở gói' },
  { id: 'bookings', label: 'Quản lý lịch tập', detail: 'Tra cứu, xếp lịch và hủy lịch (BR-14)' },
  { id: 'reports', label: 'Báo cáo & doanh thu', detail: 'Xem thống kê tài chính và xuất dữ liệu' },
  { id: 'payroll', label: 'Chấm công & lương', detail: 'Tính lương và duyệt chi lương' },
];

export function hasPermission(currentUser, requiredPermission) {
  if (!currentUser) return false;
  if (currentUser.role === 'ADMIN') return true;
  if (currentUser.status === 'LOCKED') return false;
  if (Array.isArray(currentUser.permissions)) {
    return currentUser.permissions.includes(requiredPermission);
  }
  return false;
}
