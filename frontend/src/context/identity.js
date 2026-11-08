// Danh tính hội viên đang đăng nhập. Object này được AuthContext cập nhật từ phiên (token) thật,
// các file cũ vẫn import CURRENT_MEMBER từ AppDataContext và luôn thấy giá trị mới.
export const CURRENT_MEMBER = { id: '', name: '' }

export function setIdentity(user) {
  CURRENT_MEMBER.id = user ? String(user.id) : ''
  CURRENT_MEMBER.name = user ? user.fullName || user.email : ''
}
