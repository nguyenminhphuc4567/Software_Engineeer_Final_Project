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
    membership: {
      planName: 'Gói Tiêu Chuẩn (Pro)',
      status: 'ACTIVE',
      startDate: day(-20),
      endDate: day(70),
      remainingSessions: 8,
      totalSessions: 10,
    },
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
    if (raw) return JSON.parse(raw)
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
  const profileAvatars = data.profileAvatars || {}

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

  const resetDemo = () => setData(buildSeed())

  const value = {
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
  }

  return createElement(AppDataContext.Provider, { value }, children)
}

export function useAppData() {
  const ctx = useContext(AppDataContext)
  if (!ctx) throw new Error('useAppData phải nằm trong <AppDataProvider>')
  return ctx
}
