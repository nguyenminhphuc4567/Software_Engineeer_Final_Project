import { createContext, useContext, useState, useEffect, createElement } from 'react'
import { mockPTs } from '../data/mockPTs'
import { addDays, toDateStr, slotEnd, toDateTime, isPast, fmtDate, defaultSlotStatus } from '../utils/datetime'

const STORAGE_KEY = 'fithub_data_v1'

// Người dùng giả đang đăng nhập. Khi có backend sẽ lấy từ token
export const CURRENT_MEMBER = { id: 'member-1', name: 'Nguyễn Văn A' }
export const CURRENT_PT_ID = 1 // Nguyễn Chí Nguyên

// Quy tắc hủy lịch. SRS đang mâu thuẫn (BR-14 so với FR-22/UC-14), nhóm cần chốt:
// true  = hủy sát giờ vẫn được nhưng KHÔNG hoàn lượt (theo FR-22, UC-14)
// false = hủy sát giờ bị chặn, phải nhờ Staff (theo BR-14)
export const CANCEL_LIMIT_HOURS = 2
export const ALLOW_LATE_CANCEL = true

const ACTIVE = ['PENDING', 'CONFIRMED']
const ok = (extra = {}) => ({ ok: true, ...extra })
const fail = (code, message) => ({ ok: false, code, message })

// Dữ liệu mẫu, ngày tính theo hôm nay để lúc nào demo cũng có lịch sắp tới
function buildSeed() {
  const today = new Date()
  const day = (n) => toDateStr(addDays(today, n))
  const monthKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`
  let n = 0
  const make = (ptId, memberId, memberName, date, start, status, extra = {}) => {
    n += 1
    const pt = mockPTs.find((p) => p.id === ptId)
    return {
      id: `BK-${date.replace(/-/g, '')}-${String(n).padStart(3, '0')}`,
      memberId,
      memberName,
      ptId,
      ptName: pt.name,
      ptAvatar: pt.avatar,
      date,
      start,
      end: slotEnd(start),
      note: '',
      status,
      ...extra,
    }
  }

  return {
    employees: [
      { id: 'staff-1', name: 'Trần Minh Anh', email: 'staff@fithub.vn', phone: '0900000010', employeeType: 'STAFF', employmentType: 'FULL_TIME', position: 'Nhân viên vận hành', status: 'ACTIVE', hourlyRate: 45000, joinedAt: day(-180) },
      { id: 'staff-2', name: 'Lê Hoàng Nam', email: 'nam.staff@fithub.vn', phone: '0900000011', employeeType: 'STAFF', employmentType: 'PART_TIME', position: 'Nhân viên vận hành', status: 'ACTIVE', hourlyRate: 38000, joinedAt: day(-90) },
      { id: 'pt-1', name: 'Nguyễn Chí Nguyên', email: 'pt.nguyen@test.com', phone: '0900000021', employeeType: 'PT', employmentType: 'TRAINER', position: 'Personal Trainer', status: 'ACTIVE', baseSalary: 9000000, showRate: 180000, joinedAt: day(-360), ptId: 1 },
      { id: 'pt-2', name: 'Lê Hoàng Yến', email: 'pt.yen@test.com', phone: '0900000022', employeeType: 'PT', employmentType: 'TRAINER', position: 'Personal Trainer', status: 'ACTIVE', baseSalary: 8500000, showRate: 160000, joinedAt: day(-300), ptId: 2 },
      { id: 'pt-3', name: 'Trần Quốc Bảo', email: 'pt.bao@test.com', phone: '0900000023', employeeType: 'PT', employmentType: 'TRAINER', position: 'Personal Trainer', status: 'ACTIVE', baseSalary: 10000000, showRate: 200000, joinedAt: day(-240), ptId: 3 },
    ],
    payrollRecords: {
      [`staff-1_${monthKey}`]: { hoursWorked: 168 },
      [`staff-2_${monthKey}`]: { hoursWorked: 72 },
      [`pt-1_${monthKey}`]: { showsTaught: 26 },
      [`pt-2_${monthKey}`]: { showsTaught: 21 },
      [`pt-3_${monthKey}`]: { showsTaught: 29 },
    },
    membership: {
      planName: 'Gói Tiêu Chuẩn (Pro)',
      status: 'ACTIVE',
      startDate: day(-20),
      endDate: day(70),
      remainingSessions: 8,
      totalSessions: 10,
    },
    staffAccounts: [
      { id: 'staff-1', name: 'Trần Minh Anh', email: 'staff@fithub.vn', phone: '0900000010', status: 'ACTIVE', permissions: ['members', 'pts', 'plans', 'bookings', 'reports'], createdAt: day(-30) },
      { id: 'staff-2', name: 'Lê Hoàng Nam', email: 'nam.staff@fithub.vn', phone: '0900000011', status: 'ACTIVE', permissions: ['members', 'bookings', 'reports'], createdAt: day(-15) },
    ],
    members: [
      { id: CURRENT_MEMBER.id, name: CURRENT_MEMBER.name, email: 'member.a@example.com', phone: '0900000001', status: 'ACTIVE', joinedAt: day(-90) },
      { id: 'member-2', name: 'Trần Thị B', email: 'member.b@example.com', phone: '0900000002', status: 'ACTIVE', joinedAt: day(-60) },
      { id: 'member-3', name: 'Lê Minh C', email: 'member.c@example.com', phone: '0900000003', status: 'ACTIVE', joinedAt: day(-35) },
      { id: 'member-4', name: 'Phạm Quốc D', email: 'member.d@example.com', phone: '0900000004', status: 'LOCKED', joinedAt: day(-20) },
    ],
    // Lịch sử giao dịch mẫu: chỉ giao dịch PAID mới được tính vào tổng chi tiêu.
    purchases: [
      { id: 'TX-1001', memberId: CURRENT_MEMBER.id, memberName: CURRENT_MEMBER.name, itemName: 'Gói Tiêu Chuẩn (Pro)', category: 'MEMBERSHIP', amount: 1299000, status: 'PAID', paidAt: day(-20), method: 'Chuyển khoản' },
      { id: 'TX-1002', memberId: CURRENT_MEMBER.id, memberName: CURRENT_MEMBER.name, itemName: 'Gói buổi PT bổ sung', category: 'PT_PACKAGE', amount: 900000, status: 'PAID', paidAt: day(-12), method: 'Tiền mặt' },
      { id: 'TX-1003', memberId: 'member-2', memberName: 'Trần Thị B', itemName: 'Gói Cao Cấp (VIP)', category: 'MEMBERSHIP', amount: 3899000, status: 'PAID', paidAt: day(-18), method: 'Chuyển khoản' },
      { id: 'TX-1004', memberId: 'member-2', memberName: 'Trần Thị B', itemName: 'Gói buổi PT bổ sung', category: 'PT_PACKAGE', amount: 1800000, status: 'PAID', paidAt: day(-8), method: 'Thẻ' },
      { id: 'TX-1005', memberId: 'member-3', memberName: 'Lê Minh C', itemName: 'Gói Cơ Bản (Basic)', category: 'MEMBERSHIP', amount: 499000, status: 'PAID', paidAt: day(-10), method: 'Tiền mặt' },
      { id: 'TX-1006', memberId: 'member-4', memberName: 'Phạm Quốc D', itemName: 'Gói Tiêu Chuẩn (Pro)', category: 'MEMBERSHIP', amount: 1299000, status: 'REFUNDED', paidAt: day(-15), method: 'Chuyển khoản' },
    ],
    memberMemberships: {
      [CURRENT_MEMBER.id]: { planName: 'Gói Tiêu Chuẩn (Pro)', startDate: day(-20), endDate: day(70), status: 'ACTIVE', remainingSessions: 8 },
      'member-2': { planName: 'Gói Cao Cấp (VIP)', startDate: day(-18), endDate: day(347), status: 'ACTIVE', remainingSessions: 24 },
      'member-3': { planName: 'Gói Cơ Bản (Basic)', startDate: day(-10), endDate: day(20), status: 'ACTIVE', remainingSessions: 2 },
      'member-4': { planName: 'Gói Tiêu Chuẩn (Pro)', startDate: day(-15), endDate: day(75), status: 'REFUNDED', remainingSessions: 0 },
    },
    loyaltyThresholds: { silver: 5000000, gold: 15000000, platinum: 30000000 },
    plans: [
      { id: 'plan-basic', name: 'Gói Cơ Bản (Basic)', price: 499000, durationDays: 30, ptSessions: 2, status: 'ACTIVE', description: 'Gói tập cơ bản', perks: ['Truy cập khu vực Gym', 'Tủ đồ và phòng tắm'], terms: 'Áp dụng theo quy định FitHub.' },
      { id: 'plan-pro', name: 'Gói Tiêu Chuẩn (Pro)', price: 1299000, durationDays: 90, ptSessions: 10, status: 'ACTIVE', description: 'Gói tập tiêu chuẩn', featured: true, perks: ['Gym, Yoga và Cardio', '10 buổi PT'], terms: 'Áp dụng theo quy định FitHub.' },
      { id: 'plan-vip', name: 'Gói Cao Cấp (VIP)', price: 3899000, durationDays: 365, ptSessions: 30, status: 'ACTIVE', description: 'Gói tập cao cấp', perks: ['Toàn bộ dịch vụ', '30 buổi PT'], terms: 'Áp dụng theo quy định FitHub.' },
    ],
    ptStatus: { 1: 'APPROVED', 2: 'APPROVED', 3: 'PENDING' },
    bookings: [
      make(1, CURRENT_MEMBER.id, CURRENT_MEMBER.name, day(1), '09:00', 'CONFIRMED', {
        note: 'Tập trung siết cơ bụng và ngực',
        message: 'Nhớ mang khăn tập nhé!',
      }),
      make(2, CURRENT_MEMBER.id, CURRENT_MEMBER.name, day(2), '14:00', 'PENDING', { note: 'Giãn cơ cổ vai gáy' }),
      make(1, CURRENT_MEMBER.id, CURRENT_MEMBER.name, day(-7), '08:30', 'COMPLETED', { note: 'Cardio cường độ cao' }),
      make(1, 'member-2', 'Trần Thị B', day(1), '14:00', 'PENDING'),
      make(1, 'member-3', 'Lê Minh C', day(2), '10:00', 'PENDING', { note: 'Cardio giảm cân' }),
      make(1, 'member-4', 'Phạm Quốc D', day(-1), '08:00', 'CONFIRMED', { note: 'Bài ngực và tay sau' }),
    ],
    scheduleOverrides: {}, // key: `${ptId}_${date}_${time}` -> 'OPEN' | 'BLOCKED'
    seq: n,
  }
}

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const saved = JSON.parse(raw)
      const seed = buildSeed()
      return {
        ...seed,
        ...saved,
        members: saved.members || seed.members,
        staffAccounts: saved.staffAccounts || seed.staffAccounts,
        employees: saved.employees || seed.employees,
        payrollRecords: saved.payrollRecords || seed.payrollRecords,
        plans: saved.plans || seed.plans,
        purchases: saved.purchases || seed.purchases,
        memberMemberships: saved.memberMemberships || seed.memberMemberships,
        loyaltyThresholds: saved.loyaltyThresholds || seed.loyaltyThresholds,
        ptStatus: saved.ptStatus || seed.ptStatus,
      }
    }
  } catch {
    // dữ liệu hỏng thì dùng dữ liệu mẫu
  }
  return buildSeed()
}

const AppDataContext = createContext(null)

export function AppDataProvider({ children }) {
  const [data, setData] = useState(load)

  // Lưu mỗi khi dữ liệu đổi
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
    } catch {
      // bỏ qua nếu trình duyệt không cho lưu
    }
  }, [data])

  // Đồng bộ giữa 2 tab (tab Member và tab PT mở cạnh nhau)
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === STORAGE_KEY && e.newValue) setData(JSON.parse(e.newValue))
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const { membership, bookings, scheduleOverrides } = data
  const members = data.members || []
  const plans = data.plans || []
  const staffAccounts = data.staffAccounts || []
  const employees = data.employees || []
  const payrollRecords = data.payrollRecords || {}
  const ptStatus = data.ptStatus || {}
  const profileAvatars = data.profileAvatars || {}
  const purchases = data.purchases || []
  const memberMemberships = data.memberMemberships || {}
  const loyaltyThresholds = data.loyaltyThresholds || { silver: 5000000, gold: 15000000, platinum: 30000000 }

  const setProfileAvatar = (role, avatar) =>
    setData((current) => ({
      ...current,
      profileAvatars: { ...(current.profileAvatars || {}), [role]: avatar },
    }))

  // ===== Truy vấn =====
  const findActiveBooking = (ptId, date, time) =>
    bookings.find((b) => ACTIVE.includes(b.status) && b.ptId === ptId && b.date === date && b.start === time)

  // 'BOOKED' | 'OPEN' | 'BLOCKED'
  const getSlotStatus = (ptId, date, time) => {
    if (findActiveBooking(ptId, date, time)) return 'BOOKED'
    return scheduleOverrides[`${ptId}_${date}_${time}`] ?? defaultSlotStatus(date, time)
  }

  const memberHasBookingAt = (date, time) =>
    bookings.some(
      (b) => ACTIVE.includes(b.status) && b.memberId === CURRENT_MEMBER.id && b.date === date && b.start === time
    )

  const getCancelInfo = (b) => {
    const hoursLeft = (toDateTime(b.date, b.start) - new Date()) / 3600000
    const refund = hoursLeft >= CANCEL_LIMIT_HOURS
    const started = hoursLeft <= 0
    return { hoursLeft, refund, started, canCancel: !started && (refund || ALLOW_LATE_CANCEL) }
  }

  // ===== Thay đổi dữ liệu =====
  // Booking và số lượt PT được cập nhật trong CÙNG MỘT lần setData (tinh thần NFR-10)
  const patchBooking = (id, patch, sessionDelta = 0) =>
    setData({
      ...data,
      bookings: bookings.map((b) => (b.id === id ? { ...b, ...patch } : b)),
      membership: {
        ...membership,
        remainingSessions: Math.min(membership.totalSessions, membership.remainingSessions + sessionDelta),
      },
    })

  // Member đặt lịch (UC-12). Kiểm tra lại toàn bộ lúc xác nhận (FR-18)
  const createBooking = ({ ptId, date, start, note }) => {
    const pt = mockPTs.find((p) => p.id === ptId)
    if (!pt) return fail('PT_NOT_FOUND', 'Không tìm thấy huấn luyện viên.')
    if (membership.status !== 'ACTIVE' || membership.endDate < date)
      return fail('NOT_ACTIVE_MEMBERSHIP', 'Gói tập của bạn không còn hiệu lực vào ngày này.') // BR-12
    if (membership.remainingSessions <= 0)
      return fail('NO_SESSION_LEFT', 'Bạn đã hết lượt PT trong gói. Vui lòng mua thêm gói.') // UC-12 AF-3
    if (isPast(date, start)) return fail('SLOT_UNAVAILABLE', 'Khung giờ này đã qua. Vui lòng chọn giờ khác.')
    if (getSlotStatus(ptId, date, start) !== 'OPEN')
      return fail('SLOT_TAKEN', 'Khung giờ vừa được người khác đặt hoặc không còn khả dụng. Vui lòng chọn khung giờ khác.') // UC-12 AF-1, BR-04, BR-05
    if (memberHasBookingAt(date, start))
      return fail('TIME_CONFLICT', 'Bạn đã có một lịch tập khác vào khung giờ này.') // BR-13

    const seq = data.seq + 1
    const booking = {
      id: `BK-${date.replace(/-/g, '')}-${String(seq).padStart(3, '0')}`, // FR-20
      memberId: CURRENT_MEMBER.id,
      memberName: CURRENT_MEMBER.name,
      ptId,
      ptName: pt.name,
      ptAvatar: pt.avatar,
      date,
      start,
      end: slotEnd(start),
      note: note || '',
      status: 'PENDING',
    }
    setData({
      ...data,
      seq,
      bookings: [...bookings, booking],
      membership: { ...membership, remainingSessions: membership.remainingSessions - 1 },
    })
    return ok({ booking })
  }

  // Member hủy lịch (UC-14)
  const cancelBooking = (id) => {
    const b = bookings.find((x) => x.id === id && x.memberId === CURRENT_MEMBER.id) // chỉ booking của mình (NFR-16)
    if (!b) return fail('NOT_FOUND', 'Không tìm thấy booking.')
    if (!ACTIVE.includes(b.status)) return fail('INVALID_STATE', 'Booking này không thể hủy.')
    const info = getCancelInfo(b)
    if (!info.canCancel)
      return fail(
        'TOO_LATE',
        info.started
          ? 'Buổi tập đã bắt đầu, vui lòng liên hệ Staff.'
          : `Chỉ được tự hủy trước giờ tập tối thiểu ${CANCEL_LIMIT_HOURS} tiếng. Vui lòng liên hệ Staff.`
      )
    patchBooking(id, { status: 'CANCELLED', refunded: info.refund }, info.refund ? 1 : 0)
    return ok({ refunded: info.refund })
  }

  // PT xác nhận (FR-24)
  const confirmBooking = (id, message) => {
    const b = bookings.find((x) => x.id === id && x.ptId === CURRENT_PT_ID) // BR-07
    if (!b) return fail('NOT_FOUND', 'Không tìm thấy booking.')
    if (b.status !== 'PENDING') return fail('INVALID_STATE', 'Booking này không còn ở trạng thái chờ xác nhận.')
    patchBooking(id, { status: 'CONFIRMED', message: message || '' })
    return ok()
  }

  // PT từ chối (FR-25): bắt buộc có lý do, hoàn lượt cho Member
  const rejectBooking = (id, reason) => {
    const b = bookings.find((x) => x.id === id && x.ptId === CURRENT_PT_ID)
    if (!b) return fail('NOT_FOUND', 'Không tìm thấy booking.')
    if (b.status !== 'PENDING') return fail('INVALID_STATE', 'Booking này không còn ở trạng thái chờ xác nhận.')
    if (!reason) return fail('REASON_REQUIRED', 'Vui lòng chọn lý do từ chối.')
    patchBooking(id, { status: 'REJECTED', rejectReason: reason, refunded: true }, 1)
    return ok()
  }

  // PT đánh dấu hoàn thành (BR-15): chỉ sau khi buổi tập kết thúc
  const completeBooking = (id) => {
    const b = bookings.find((x) => x.id === id && x.ptId === CURRENT_PT_ID)
    if (!b) return fail('NOT_FOUND', 'Không tìm thấy booking.')
    if (b.status !== 'CONFIRMED') return fail('INVALID_STATE', 'Chỉ booking đã xác nhận mới hoàn thành được.')
    if (toDateTime(b.date, b.end) > new Date()) return fail('NOT_ENDED', 'Buổi tập chưa kết thúc.')
    patchBooking(id, { status: 'COMPLETED' })
    return ok()
  }

  // PT lưu lịch làm việc (UC-15). changes: { 'YYYY-MM-DD_HH:MM': 'OPEN' | 'BLOCKED' }
  const saveSchedule = (changes) => {
    const next = { ...scheduleOverrides }
    for (const [key, status] of Object.entries(changes)) {
      const [date, time] = key.split('_')
      if (findActiveBooking(CURRENT_PT_ID, date, time)) // UC-15 AF-1: kiểm tra lại ở "server"
        return fail(
          'SLOT_BOOKED',
          `Khung giờ ${time} ngày ${fmtDate(date)} đã có Member đặt lịch. Bạn cần liên hệ Admin/Staff để hỗ trợ hủy/đổi lịch trước khi đóng slot.`
        )
      next[`${CURRENT_PT_ID}_${key}`] = status
    }
    setData({ ...data, scheduleOverrides: next })
    return ok()
  }


  // ===== Nghiệp vụ Staff: dữ liệu dùng chung với các màn hình hiện tại =====
  const updateMember = (id, patch) => {
    if (!members.some((m) => m.id === id)) return fail('NOT_FOUND', 'Không tìm thấy hội viên.')
    setData((current) => ({ ...current, members: (current.members || []).map((m) => m.id === id ? { ...m, ...patch } : m) }))
    return ok()
  }

  const addMember = (member) => {
    const id = `member-${Date.now()}`
    setData((current) => ({ ...current, members: [...(current.members || []), { ...member, id, status: 'ACTIVE', joinedAt: toDateStr(new Date()) }] }))
    return ok({ id })
  }

  const updatePT = (id, patch) => {
    const ptId = Number(id)
    if (!mockPTs.some((pt) => pt.id === ptId)) return fail('NOT_FOUND', 'Không tìm thấy PT.')
    setData((current) => ({
      ...current,
      ptStatus: { ...(current.ptStatus || {}), [ptId]: patch.status ?? (current.ptStatus || {})[ptId] ?? 'PENDING' },
      ptProfiles: { ...(current.ptProfiles || {}), [ptId]: { ...((current.ptProfiles || {})[ptId] || {}), ...patch } },
    }))
    return ok()
  }

  const getPTStatus = (id) => ptStatus[id] || 'PENDING'
  const getPTProfile = (id) => (data.ptProfiles || {})[id] || {}

  const savePlan = (plan) => {
    if (!plan.name?.trim() || Number(plan.price) < 0 || Number(plan.durationDays) <= 0)
      return fail('INVALID_PLAN', 'Vui lòng nhập tên, giá và thời hạn hợp lệ.')
    setData((current) => {
      const currentPlans = current.plans || []
      const normalized = { ...plan, price: Number(plan.price), durationDays: Number(plan.durationDays), ptSessions: Number(plan.ptSessions) }
      return { ...current, plans: plan.id
        ? currentPlans.map((p) => p.id === plan.id ? { ...p, ...normalized } : p)
        : [...currentPlans, { ...normalized, id: `plan-${Date.now()}`, status: plan.status || 'ACTIVE' }] }
    })
    return ok()
  }

  const updatePlanStatus = (id, status) => {
    setData((current) => ({ ...current, plans: (current.plans || []).map((p) => p.id === id ? { ...p, status } : p) }))
    return ok()
  }

  const staffUpdateBooking = (id, patch) => {
    const booking = bookings.find((b) => b.id === id)
    if (!booking) return fail('NOT_FOUND', 'Không tìm thấy booking.')
    if (!ACTIVE.includes(booking.status)) return fail('INVALID_STATE', 'Booking không còn ở trạng thái có thể xử lý.')
    setData((current) => ({ ...current, bookings: (current.bookings || []).map((b) => b.id === id ? { ...b, ...patch, staffUpdatedAt: new Date().toISOString() } : b) }))
    return ok()
  }

  // ===== Nghiệp vụ Admin: quản lý tài khoản và phạm vi quyền Staff (demo localStorage) =====
  const saveStaffAccount = (account) => {
    if (!account.name?.trim() || !account.email?.trim()) return fail('INVALID_STAFF', 'Vui lòng nhập họ tên và email.')
    const duplicate = staffAccounts.some((x) => x.email.toLowerCase() === account.email.trim().toLowerCase() && x.id !== account.id)
    if (duplicate) return fail('DUPLICATE_EMAIL', 'Email nhân viên đã tồn tại.')
    setData((current) => {
      const list = current.staffAccounts || []
      const roster = current.employees || []
      if (account.id) return {
        ...current,
        staffAccounts: list.map((x) => x.id === account.id ? { ...x, ...account, email: account.email.trim() } : x),
        employees: roster.map((x) => x.id === account.id ? { ...x, name: account.name, email: account.email.trim(), phone: account.phone || x.phone } : x),
      }
      const id = `staff-${Date.now()}`
      const created = { ...account, id, email: account.email.trim(), status: 'ACTIVE', createdAt: toDateStr(new Date()) }
      return {
        ...current,
        staffAccounts: [...list, created],
        employees: [...roster, { id, name: created.name, email: created.email, phone: created.phone || '', employeeType: 'STAFF', employmentType: 'FULL_TIME', position: 'Nhân viên vận hành', status: 'ACTIVE', hourlyRate: 40000, joinedAt: toDateStr(new Date()) }],
      }
    })
    return ok()
  }

  const updateStaffAccount = (id, patch) => {
    if (!staffAccounts.some((x) => x.id === id)) return fail('NOT_FOUND', 'Không tìm thấy tài khoản Staff.')
    setData((current) => ({
      ...current,
      staffAccounts: (current.staffAccounts || []).map((x) => x.id === id ? { ...x, ...patch } : x),
      employees: (current.employees || []).map((x) => x.id === id ? { ...x, ...(patch.name ? { name: patch.name } : {}), ...(patch.email ? { email: patch.email } : {}), ...(patch.phone ? { phone: patch.phone } : {}), ...(patch.status ? { status: patch.status } : {}) } : x),
    }))
    return ok()
  }

  // Hồ sơ nhân sự và cấu hình lương do Admin quản lý trong bản demo.
  const saveEmployee = (employee) => {
    if (!employee.name?.trim() || !employee.email?.trim()) return fail('INVALID_EMPLOYEE', 'Vui lòng nhập họ tên và email nhân viên.')
    const duplicate = employees.some((x) => x.email?.toLowerCase() === employee.email.trim().toLowerCase() && x.id !== employee.id)
    if (duplicate) return fail('DUPLICATE_EMAIL', 'Email nhân viên đã tồn tại.')
    setData((current) => {
      const list = current.employees || []
      if (employee.id) return {
        ...current,
        employees: list.map((x) => x.id === employee.id ? { ...x, ...employee, email: employee.email.trim() } : x),
        staffAccounts: (current.staffAccounts || []).map((x) => x.id === employee.id ? { ...x, name: employee.name, email: employee.email.trim(), phone: employee.phone || x.phone } : x),
      }
      const id = `${employee.employeeType === 'PT' ? 'pt' : 'staff'}-${Date.now()}`
      return { ...current, employees: [...list, { ...employee, id, email: employee.email.trim(), status: employee.status || 'ACTIVE', joinedAt: toDateStr(new Date()) }] }
    })
    return ok()
  }

  const updateEmployee = (id, patch) => {
    if (!employees.some((x) => x.id === id)) return fail('NOT_FOUND', 'Không tìm thấy nhân viên.')
    setData((current) => ({
      ...current,
      employees: (current.employees || []).map((x) => x.id === id ? { ...x, ...patch } : x),
      staffAccounts: (current.staffAccounts || []).map((x) => x.id === id ? { ...x, ...(patch.status ? { status: patch.status } : {}), ...(patch.name ? { name: patch.name } : {}), ...(patch.email ? { email: patch.email } : {}), ...(patch.phone ? { phone: patch.phone } : {}) } : x),
    }))
    return ok()
  }

  const savePayrollRecord = (employeeId, month, values) => {
    if (!employees.some((x) => x.id === employeeId)) return fail('NOT_FOUND', 'Không tìm thấy nhân viên.')
    const numericFields = ['hoursWorked', 'showsTaught']
    for (const field of numericFields) if (values[field] != null && (!Number.isFinite(Number(values[field])) || Number(values[field]) < 0)) return fail('INVALID_VALUE', 'Số giờ và số buổi dạy phải là số không âm.')
    setData((current) => ({ ...current, payrollRecords: { ...(current.payrollRecords || {}), [`${employeeId}_${month}`]: { ...((current.payrollRecords || {})[`${employeeId}_${month}`] || {}), ...values, updatedAt: new Date().toISOString() } } }))
    return ok()
  }

  // Lịch sử mua hàng và tổng chi tiêu: chỉ PAID được cộng; REFUNDED không tính.
  const addPurchase = (purchase) => {
    if (!purchase.memberId || !purchase.itemName || !Number.isFinite(Number(purchase.amount)) || Number(purchase.amount) < 0) return fail('INVALID_PURCHASE', 'Thông tin giao dịch không hợp lệ.')
    const member = members.find((m) => m.id === purchase.memberId)
    if (!member) return fail('MEMBER_NOT_FOUND', 'Không tìm thấy hội viên.')
    const record = {
      id: `TX-${Date.now()}`, memberId: member.id, memberName: member.name,
      itemName: purchase.itemName, category: purchase.category || 'OTHER',
      amount: Number(purchase.amount), status: purchase.status || 'PAID',
      paidAt: purchase.paidAt || toDateStr(new Date()), method: purchase.method || 'Chưa xác định',
    }
    setData((current) => ({ ...current, purchases: [...(current.purchases || []), record] }))
    return ok({ purchase: record })
  }

  const updatePurchaseStatus = (id, status) => {
    if (!['PAID', 'PENDING', 'REFUNDED'].includes(status)) return fail('INVALID_STATUS', 'Trạng thái giao dịch không hợp lệ.')
    setData((current) => ({ ...current, purchases: (current.purchases || []).map((p) => p.id === id ? { ...p, status } : p) }))
    return ok()
  }

  const updateLoyaltyThresholds = (thresholds) => {
    const values = ['silver', 'gold', 'platinum'].map((key) => Number(thresholds[key]))
    if (values.some((v) => !Number.isFinite(v) || v < 0) || !(values[0] <= values[1] && values[1] <= values[2]))
      return fail('INVALID_THRESHOLDS', 'Ngưỡng xếp hạng phải không âm và tăng dần.')
    setData((current) => ({ ...current, loyaltyThresholds: { ...thresholds } }))
    return ok()
  }

  const resetDemo = () => setData(buildSeed())

  const value = {
    membership,
    bookings,
    scheduleOverrides,
    profileAvatars,
    setProfileAvatar,
    findActiveBooking,
    getSlotStatus,
    memberHasBookingAt,
    getCancelInfo,
    createBooking,
    cancelBooking,
    confirmBooking,
    rejectBooking,
    completeBooking,
    saveSchedule,
    members,
    purchases,
    memberMemberships,
    loyaltyThresholds,
    addPurchase,
    updatePurchaseStatus,
    updateLoyaltyThresholds,
    plans,
    staffAccounts,
    employees,
    payrollRecords,
    saveEmployee,
    updateEmployee,
    savePayrollRecord,
    saveStaffAccount,
    updateStaffAccount,
    addMember,
    updateMember,
    updatePT,
    getPTStatus,
    getPTProfile,
    savePlan,
    updatePlanStatus,
    staffUpdateBooking,
    resetDemo,
  }

  return createElement(AppDataContext.Provider, { value }, children)
}

export function useAppData() {
  const ctx = useContext(AppDataContext)
  if (!ctx) throw new Error('useAppData phải nằm trong <AppDataProvider>')
  return ctx
}
