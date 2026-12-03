import { api } from '../services/http'
import { createContext, useContext, useState, useEffect, createElement } from 'react'
import { mockPTs } from '../data/mockPTs'
import {
  addDays,
  toDateStr,
  slotEnd,
  toDateTime,
  isPast,
  fmtDate,
  defaultSlotStatus,
} from '../utils/datetime'
import { CURRENT_MEMBER } from './identity'
import { useMembership } from './MembershipContext'

const STORAGE_KEY = 'fithub_data_v1'

// Danh tính lấy từ phiên đăng nhập thật (token). Object được AuthContext cập nhật, xem context/identity.js
export { CURRENT_MEMBER }
export const CURRENT_PT_ID = 1 // Nguyễn Chí Nguyên

// Quy tắc hủy lịch. SRS đang mâu thuẫn (BR-14 so với FR-22/UC-14), nhóm cần chốt:
// true  = hủy sát giờ vẫn được nhưng KHÔNG hoàn lượt (theo FR-22, UC-14)
// false = hủy sát giờ bị chặn, phải nhờ Staff (theo BR-14)
export const CANCEL_LIMIT_HOURS = 2
export const ALLOW_LATE_CANCEL = true

const ACTIVE = ['PENDING', 'CONFIRMED']
const ok = (extra = {}) => ({ ok: true, ...extra })
const fail = (code, message) => ({ ok: false, code, message })

const DEFAULT_MEMBERS = [
  {
    id: 'member-1',
    name: 'Nguyễn Văn A',
    email: 'member@test.com',
    phone: '0901234567',
    status: 'ACTIVE',
    joinedAt: '2026-01-01',
  },
]
const DEFAULT_THRESHOLDS = { silver: 5000000, gold: 15000000, platinum: 30000000 }

const DEMO_MEMBER = { id: 'member-1', name: 'Nguyễn Văn A' }

// Dữ liệu mẫu, ngày tính theo hôm nay để lúc nào demo cũng có lịch sắp tới
function buildSeed() {
  const today = new Date()
  const day = (n) => toDateStr(addDays(today, n))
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
    // membership và purchases không còn nằm ở đây: lấy từ API (MembershipContext)
    sessionDeltas: {}, // memberId -> số buổi PT đã trừ/hoàn bởi luồng đặt lịch demo (chưa nối API booking)
    bookings: [
      make(1, DEMO_MEMBER.id, DEMO_MEMBER.name, day(1), '09:00', 'CONFIRMED', {
        note: 'Tập trung siết cơ bụng và ngực',
        message: 'Nhớ mang khăn tập nhé!',
      }),
      make(2, DEMO_MEMBER.id, DEMO_MEMBER.name, day(2), '14:00', 'PENDING', {
        note: 'Giãn cơ cổ vai gáy',
      }),
      make(1, DEMO_MEMBER.id, DEMO_MEMBER.name, day(-7), '08:30', 'COMPLETED', {
        note: 'Cardio cường độ cao',
      }),
      make(1, 'member-2', 'Trần Thị B', day(1), '14:00', 'PENDING'),
      make(1, 'member-3', 'Lê Minh C', day(2), '10:00', 'PENDING', { note: 'Cardio giảm cân' }),
      make(1, 'member-4', 'Phạm Quốc D', day(-1), '08:00', 'CONFIRMED', {
        note: 'Bài ngực và tay sau',
      }),
    ],
    scheduleOverrides: {}, // key: `${ptId}_${date}_${time}` -> 'OPEN' | 'BLOCKED'
    seq: n,
    staffAccounts: [
      {
        id: 'staff_1',
        name: 'Nhân viên Vận hành',
        email: 'staff@fithub.vn',
        phone: '0901234567',
        status: 'ACTIVE',
        permissions: ['members', 'pts', 'plans', 'bookings', 'reports'],
      },
    ],
    employees: [
      {
        id: 'EMP-01',
        name: 'Nguyễn Văn Staff',
        email: 'staff@fithub.vn',
        phone: '0901234567',
        employeeType: 'STAFF',
        employmentType: 'FULL_TIME',
        position: 'Nhân viên vận hành',
        status: 'ACTIVE',
        hourlyRate: 40000,
        baseSalary: 9000000,
      },
      {
        id: 'EMP-02',
        name: 'Nguyễn Chí Nguyên',
        email: 'pt.nguyen@test.com',
        phone: '0909876543',
        employeeType: 'PT',
        employmentType: 'TRAINER',
        position: 'Personal Trainer',
        status: 'ACTIVE',
        baseSalary: 5000000,
        showRate: 180000,
      },
    ],
    plans: [
      {
        id: 'plan-1',
        name: 'Gói Tiêu Chuẩn (Pro)',
        price: 1500000,
        durationDays: 30,
        ptSessions: 10,
        description: 'Gói tập luyện cơ bản kèm 10 buổi PT',
        status: 'ACTIVE',
      },
      {
        id: 'plan-2',
        name: 'Gói Nâng Cao (VIP)',
        price: 3000000,
        durationDays: 90,
        ptSessions: 30,
        description: 'Gói toàn diện kèm 30 buổi PT',
        status: 'ACTIVE',
      },
    ],
    members: DEFAULT_MEMBERS,
    ptOverrides: {}, // ptId -> { status, specialties, bio, staffNote }
    payrollRecords: {},
    loyaltyThresholds: DEFAULT_THRESHOLDS,
  }
}

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      // Gộp với dữ liệu mẫu để bản lưu cũ (thiếu employees, plans, ...) vẫn có dữ liệu
      const saved = JSON.parse(raw)
      const seed = buildSeed()
      const merged = { ...seed, ...saved }
      delete merged.membership
      delete merged.purchases
      delete merged.memberMemberships // dữ liệu cũ, nay lấy từ API
      for (const key of ['employees', 'staffAccounts', 'plans', 'members']) {
        if (!Array.isArray(saved[key]) || saved[key].length === 0) merged[key] = seed[key]
      }
      return merged
    }
  } catch {
    // dữ liệu hỏng thì dùng dữ liệu mẫu
  }
  return buildSeed()
}

const AppDataContext = createContext(null)

export function AppDataProvider({ children }) {
  const [data, setData] = useState(load)
  // SYNC_API_REAL_DATA: Tự động nạp dữ liệu thật từ Backend API cho Staff & Admin Dashboard
  useEffect(() => {
    const token = localStorage.getItem('token')
    const role = localStorage.getItem('role')
    if (!token) return

    if (role === 'ADMIN' || role === 'STAFF') {
      api
        .adminPlans?.()
        .then((realPlans) => {
          if (realPlans && realPlans.length > 0) {
            setData((curr) => ({ ...curr, plans: realPlans }))
          }
        })
        .catch(() => {})

      api
        .staffPts?.()
        .then((realPts) => {
          if (realPts && realPts.length > 0) {
            setData((curr) => ({ ...curr, pts: realPts }))
          }
        })
        .catch(() => {})

      api
        .staffMembers?.()
        .then((realMembers) => {
          if (realMembers && realMembers.length > 0) {
            setData((curr) => ({ ...curr, members: realMembers }))
          }
        })
        .catch(() => {})
    }

    if (role === 'ADMIN') {
      api
        .adminEmployees?.()
        .then((realEmps) => {
          if (realEmps && realEmps.length > 0) {
            setData((curr) => ({ ...curr, employees: realEmps }))
          }
        })
        .catch(() => {})

      const d = new Date()
      const monthStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
      api
        .adminPayroll?.(monthStr)
        .then((records) => {
          if (records && records.length > 0) {
            const map = {}
            records.forEach((r) => {
              map[`${r.accountId}_${r.month}`] = r
            })
            setData((curr) => ({
              ...curr,
              payrollRecords: { ...(curr.payrollRecords || {}), ...map },
            }))
          }
        })
        .catch(() => {})
    }
  }, [])

  // Lưu mỗi khi dữ liệu đổi
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
    } catch {
      // bỏ qua nếu trình duyệt không cho lưu
    }
  }, [data])

  // Đồng bộ giữa các tab
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key !== STORAGE_KEY || !e.newValue) return
      try {
        setData(JSON.parse(e.newValue))
      } catch {
        // bỏ qua dữ liệu lỗi
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const { bookings, scheduleOverrides } = data
  const { legacy: apiMembership, register: apiRegister, purchases: apiPurchases } = useMembership()
  const sessionDelta = (data.sessionDeltas || {})[CURRENT_MEMBER.id] || 0
  // Gói và ngày hiệu lực do server quyết định; lượt PT trừ cục bộ của luồng đặt lịch demo cộng thêm vào
  const membership = {
    ...apiMembership,
    remainingSessions: Math.max(
      0,
      Math.min(apiMembership.totalSessions, apiMembership.remainingSessions + sessionDelta),
    ),
  }
  const profileAvatars = data.profileAvatars || {}
  const members = data.members || DEFAULT_MEMBERS
  const ptOverrides = data.ptOverrides || {}

  const setProfileAvatar = (role, avatar) =>
    setData((current) => ({
      ...current,
      profileAvatars: { ...(current.profileAvatars || {}), [role]: avatar },
    }))

  // ===== Truy vấn =====
  const findActiveBooking = (ptId, date, time) =>
    bookings.find(
      (b) => ACTIVE.includes(b.status) && b.ptId === ptId && b.date === date && b.start === time,
    )

  // 'BOOKED' | 'OPEN' | 'BLOCKED'
  const getSlotStatus = (ptId, date, time) => {
    if (findActiveBooking(ptId, date, time)) return 'BOOKED'
    return scheduleOverrides[`${ptId}_${date}_${time}`] ?? defaultSlotStatus(date, time)
  }

  const memberHasBookingAt = (date, time) =>
    bookings.some(
      (b) =>
        ACTIVE.includes(b.status) &&
        b.memberId === CURRENT_MEMBER.id &&
        b.date === date &&
        b.start === time,
    )

  const getCancelInfo = (b) => {
    const hoursLeft = (toDateTime(b.date, b.start) - new Date()) / 3600000
    const refund = hoursLeft >= CANCEL_LIMIT_HOURS
    const started = hoursLeft <= 0
    return { hoursLeft, refund, started, canCancel: !started && (refund || ALLOW_LATE_CANCEL) }
  }

  // ===== Thay đổi dữ liệu =====
  // Booking và số lượt PT được cập nhật trong CÙNG MỘT lần setData (tinh thần NFR-10)
  const addDelta = (deltas, memberId, n) =>
    n ? { ...deltas, [memberId]: Math.min(0, (deltas[memberId] || 0) + n) } : deltas
  const patchBooking = (id, patch, delta = 0) =>
    setData((curr) => {
      const owner = curr.bookings.find((b) => b.id === id)?.memberId
      return {
        ...curr,
        bookings: curr.bookings.map((b) => (b.id === id ? { ...b, ...patch } : b)),
        sessionDeltas: owner
          ? addDelta(curr.sessionDeltas || {}, owner, delta)
          : curr.sessionDeltas,
      }
    })

  // Member đặt lịch (UC-12). Kiểm tra lại toàn bộ lúc xác nhận (FR-18)
  const createBooking = ({ ptId, date, start, note }) => {
    const pt = mockPTs.find((p) => p.id === ptId)
    if (!pt) return fail('PT_NOT_FOUND', 'Không tìm thấy huấn luyện viên.')
    if (membership.status !== 'ACTIVE' || membership.endDate < date)
      return fail('NOT_ACTIVE_MEMBERSHIP', 'Gói tập của bạn không còn hiệu lực vào ngày này.') // BR-12
    if (membership.remainingSessions <= 0)
      return fail('NO_SESSION_LEFT', 'Bạn đã hết lượt PT trong gói. Vui lòng mua thêm gói.') // UC-12 AF-3
    if (isPast(date, start))
      return fail('SLOT_UNAVAILABLE', 'Khung giờ này đã qua. Vui lòng chọn giờ khác.')
    if (getSlotStatus(ptId, date, start) !== 'OPEN')
      return fail(
        'SLOT_TAKEN',
        'Khung giờ vừa được người khác đặt hoặc không còn khả dụng. Vui lòng chọn khung giờ khác.',
      ) // UC-12 AF-1, BR-04, BR-05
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
    setData((curr) => ({
      ...curr,
      seq,
      bookings: [...curr.bookings, booking],
      sessionDeltas: addDelta(curr.sessionDeltas || {}, CURRENT_MEMBER.id, -1),
    }))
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
          : `Chỉ được tự hủy trước giờ tập tối thiểu ${CANCEL_LIMIT_HOURS} tiếng. Vui lòng liên hệ Staff.`,
      )
    patchBooking(id, { status: 'CANCELLED', refunded: info.refund }, info.refund ? 1 : 0)
    return ok({ refunded: info.refund })
  }

  // PT xác nhận (FR-24)
  const confirmBooking = (id, message) => {
    const b = bookings.find((x) => x.id === id && x.ptId === CURRENT_PT_ID) // BR-07
    if (!b) return fail('NOT_FOUND', 'Không tìm thấy booking.')
    if (b.status !== 'PENDING')
      return fail('INVALID_STATE', 'Booking này không còn ở trạng thái chờ xác nhận.')
    patchBooking(id, { status: 'CONFIRMED', message: message || '' })
    return ok()
  }

  // PT từ chối (FR-25): bắt buộc có lý do, hoàn lượt cho Member
  const rejectBooking = (id, reason) => {
    const b = bookings.find((x) => x.id === id && x.ptId === CURRENT_PT_ID)
    if (!b) return fail('NOT_FOUND', 'Không tìm thấy booking.')
    if (b.status !== 'PENDING')
      return fail('INVALID_STATE', 'Booking này không còn ở trạng thái chờ xác nhận.')
    if (!reason) return fail('REASON_REQUIRED', 'Vui lòng chọn lý do từ chối.')
    patchBooking(id, { status: 'REJECTED', rejectReason: reason, refunded: true }, 1)
    return ok()
  }

  // PT đánh dấu hoàn thành (BR-15): chỉ sau khi buổi tập kết thúc
  const completeBooking = (id) => {
    const b = bookings.find((x) => x.id === id && x.ptId === CURRENT_PT_ID)
    if (!b) return fail('NOT_FOUND', 'Không tìm thấy booking.')
    if (b.status !== 'CONFIRMED')
      return fail('INVALID_STATE', 'Chỉ booking đã xác nhận mới hoàn thành được.')
    if (toDateTime(b.date, b.end) > new Date()) return fail('NOT_ENDED', 'Buổi tập chưa kết thúc.')
    patchBooking(id, { status: 'COMPLETED' })
    return ok()
  }

  // PT lưu lịch làm việc (UC-15). changes: { 'YYYY-MM-DD_HH:MM': 'OPEN' | 'BLOCKED' }
  const saveSchedule = (changes) => {
    const next = { ...scheduleOverrides }
    for (const [key, status] of Object.entries(changes)) {
      const [date, time] = key.split('_')
      if (findActiveBooking(CURRENT_PT_ID, date, time))
        // UC-15 AF-1
        return fail(
          'SLOT_BOOKED',
          `Khung giờ ${time} ngày ${fmtDate(date)} đã có Member đặt lịch. Bạn cần liên hệ Admin/Staff để hỗ trợ hủy/đổi lịch trước khi đóng slot.`,
        )
      next[`${CURRENT_PT_ID}_${key}`] = status
    }
    setData((curr) => ({ ...curr, scheduleOverrides: next }))
    return ok()
  }

  const resetDemo = () => setData(buildSeed())

  // ===== Staff / Admin (PHẢI nằm trong component để dùng được setData) =====
  const saveStaffAccount = (acc) => {
    const exists = Boolean(acc.id)
    const newAcc = exists ? acc : { ...acc, id: `staff_${Date.now()}`, status: 'ACTIVE' }
    setData((curr) => ({
      ...curr,
      staffAccounts: exists
        ? (curr.staffAccounts || []).map((x) => (x.id === acc.id ? newAcc : x))
        : [...(curr.staffAccounts || []), newAcc],
      // Tài khoản Staff mới cũng xuất hiện trong danh sách nhân sự
      employees: exists
        ? curr.employees
        : [
            ...(curr.employees || []),
            {
              id: `EMP-${Date.now()}`,
              name: newAcc.name,
              email: newAcc.email,
              phone: newAcc.phone || '',
              employeeType: 'STAFF',
              employmentType: 'FULL_TIME',
              position: 'Nhân viên vận hành',
              status: 'ACTIVE',
              hourlyRate: 40000,
              baseSalary: 9000000,
            },
          ],
    }))
    return ok()
  }

  const updateStaffAccount = (id, patch) => {
    setData((curr) => ({
      ...curr,
      staffAccounts: (curr.staffAccounts || []).map((x) => (x.id === id ? { ...x, ...patch } : x)),
    }))
    return ok()
  }

  const saveEmployee = (emp) => {
    const exists = Boolean(emp.id)
    const clean = {
      ...emp,
      hourlyRate: Number(emp.hourlyRate) || 0,
      baseSalary: Number(emp.baseSalary) || 0,
      showRate: Number(emp.showRate) || 0,
    }
    const newEmp = exists ? clean : { ...clean, id: `EMP-${Date.now()}` }
    setData((curr) => ({
      ...curr,
      employees: exists
        ? (curr.employees || []).map((x) => (x.id === emp.id ? newEmp : x))
        : [...(curr.employees || []), newEmp],
    }))
    return ok()
  }

  const updateEmployee = (id, patch) => {
    setData((curr) => ({
      ...curr,
      employees: (curr.employees || []).map((x) => (x.id === id ? { ...x, ...patch } : x)),
    }))
    return ok()
  }

  const savePlan = (plan) => {
    const exists = Boolean(plan.id)
    const clean = {
      ...plan,
      price: Number(plan.price) || 0, // input type=number trả về chuỗi
      durationDays: Number(plan.durationDays) || 1,
      ptSessions: Number(plan.ptSessions) || 0,
    }
    const newPlan = exists ? clean : { ...clean, id: `plan-${Date.now()}` }
    setData((curr) => ({
      ...curr,
      plans: exists
        ? (curr.plans || []).map((x) => (x.id === plan.id ? newPlan : x))
        : [...(curr.plans || []), newPlan],
    }))
    return ok()
  }

  const updatePlanStatus = (id, status) => {
    setData((curr) => ({
      ...curr,
      plans: (curr.plans || []).map((x) => (x.id === id ? { ...x, status } : x)),
    }))
    return ok()
  }

  // Hồ sơ PT do Staff chỉnh: lưu đè lên dữ liệu mockPTs
  const updatePT = (id, patch) => {
    setData((curr) => ({
      ...curr,
      ptOverrides: {
        ...(curr.ptOverrides || {}),
        [id]: { ...(curr.ptOverrides?.[id] || {}), ...patch },
      },
    }))
    return ok()
  }
  const getPTStatus = (id) => ptOverrides[id]?.status || 'APPROVED'
  const getPTProfile = (id) => ptOverrides[id] || {}

  // Staff hủy / đổi trạng thái booking. Hủy hộ thì hoàn lượt nếu booking còn hiệu lực
  const staffUpdateBooking = (id, patch) => {
    const b = bookings.find((x) => x.id === id)
    if (!b) return fail('NOT_FOUND', 'Không tìm thấy booking.')
    const refund =
      patch.status === 'CANCELLED' && ACTIVE.includes(b.status) && b.memberId === CURRENT_MEMBER.id
    patchBooking(id, { ...patch, ...(refund ? { refunded: true } : {}) }, refund ? 1 : 0)
    return ok()
  }

  const addMember = (m) => {
    const newM = {
      id: `member-${Date.now()}`,
      joinedAt: toDateStr(new Date()),
      status: 'ACTIVE',
      ...m,
    }
    setData((curr) => ({ ...curr, members: [...(curr.members || DEFAULT_MEMBERS), newM] }))
    return ok()
  }

  const updateMember = (id, patch) => {
    setData((curr) => ({
      ...curr,
      members: (curr.members || DEFAULT_MEMBERS).map((m) => (m.id === id ? { ...m, ...patch } : m)),
    }))
    return ok()
  }

  const savePayrollRecord = (empId, month, record) => {
    setData((curr) => ({
      ...curr,
      payrollRecords: {
        ...(curr.payrollRecords || {}),
        [`${empId}_${month}`]: { ...(curr.payrollRecords?.[`${empId}_${month}`] || {}), ...record },
      },
    }))
    return ok()
  }

  const updateLoyaltyThresholds = (t) => {
    const clean = {
      silver: Number(t.silver) || 0,
      gold: Number(t.gold) || 0,
      platinum: Number(t.platinum) || 0,
    }
    setData((curr) => ({ ...curr, loyaltyThresholds: clean }))
    return ok()
  }

  // Member đăng ký / gia hạn Membership (UC-05): gọi API, server tính ngày hiệu lực, số buổi và hóa đơn.
  // mode: 'extend' | 'replace'. Trả về { ok, ... } hoặc { ok:false, message, fieldErrors } như các hàm khác.
  const METHOD_CODE = {
    'Tiền mặt tại quầy': 'CASH',
    'Chuyển khoản ngân hàng': 'TRANSFER',
    'Thẻ / Ví điện tử (giả lập)': 'SIMULATED',
  }
  const registerMembership = async (
    planId,
    method,
    { mode = 'replace', simulateFailure = false } = {},
  ) => {
    try {
      const res = await apiRegister(
        planId,
        mode.toUpperCase(),
        METHOD_CODE[method] || method,
        simulateFailure,
      )
      setData((curr) => ({
        ...curr,
        sessionDeltas: { ...(curr.sessionDeltas || {}), [CURRENT_MEMBER.id]: 0 },
      }))
      return ok(res)
    } catch (e) {
      return fail(e.status || 'ERROR', e.message)
    }
  }

  const value = {
    registerMembership,
    membership,
    bookings,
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
    resetDemo,
    staffAccounts: data.staffAccounts || [],
    employees: data.employees || [],
    plans: data.plans || [],
    purchases: apiPurchases,
    memberMemberships: {}, // giữ khóa để màn Admin cũ không lỗi; dữ liệu thật nằm ở API
    payrollRecords: data.payrollRecords || {},
    loyaltyThresholds: data.loyaltyThresholds || DEFAULT_THRESHOLDS,
    members,
    saveStaffAccount,
    updateStaffAccount,
    saveEmployee,
    updateEmployee,
    savePlan,
    updatePlanStatus,
    updatePT,
    getPTStatus,
    getPTProfile,
    staffUpdateBooking,
    addMember,
    updateMember,
    savePayrollRecord,
    updateLoyaltyThresholds,
  }

  return createElement(AppDataContext.Provider, { value }, children)
}

export function useAppData() {
  const ctx = useContext(AppDataContext)
  if (!ctx) throw new Error('useAppData phải nằm trong <AppDataProvider>')
  return ctx
}
