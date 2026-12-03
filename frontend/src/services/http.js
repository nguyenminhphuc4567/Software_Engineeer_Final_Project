// Client HTTP duy nhất của frontend: gắn Bearer token, chuẩn hóa lỗi, xử lý 401.
const BASE = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080').replace(/\/$/, '')
const TIMEOUT_MS = 15000

const TOKEN_KEY = 'token' // giữ tên cũ để các guard/NavigateBar hiện có vẫn đọc được
const REFRESH_TOKEN_KEY = 'refresh_token'
const ROLE_KEY = 'role'
const USER_KEY = 'fithub_user'
const STAFF_KEY = 'staffId'

const read = (k) => {
  try {
    return localStorage.getItem(k)
  } catch {
    return null
  }
}
const write = (k, v) => {
  try {
    localStorage.setItem(k, v)
  } catch {
    /* bỏ qua */
  }
}
const del = (k) => {
  try {
    localStorage.removeItem(k)
  } catch {
    /* bỏ qua */
  }
}

export const session = {
  getToken: () => read(TOKEN_KEY),
  getRefreshToken: () => read(REFRESH_TOKEN_KEY),
  getRole: () => read(ROLE_KEY),
  getUser() {
    try {
      return JSON.parse(read(USER_KEY) || 'null')
    } catch {
      return null
    }
  },
  save({ token, refreshToken, user }) {
    write(TOKEN_KEY, token)
    if (refreshToken) write(REFRESH_TOKEN_KEY, refreshToken)
    else del(REFRESH_TOKEN_KEY)
    write(ROLE_KEY, user.role)
    write(USER_KEY, JSON.stringify(user))
  },
  setUser(user) {
    write(ROLE_KEY, user.role)
    write(USER_KEY, JSON.stringify(user))
  },
  clear() {
    del(TOKEN_KEY)
    del(REFRESH_TOKEN_KEY)
    del(ROLE_KEY)
    del(USER_KEY)
    del(STAFF_KEY)
  },
}

export class ApiError extends Error {
  constructor(status, message, fieldErrors = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.fieldErrors = fieldErrors
  }
}

const DEFAULT_MESSAGE = {
  0: 'Không kết nối được máy chủ. Hãy kiểm tra mạng hoặc thử lại sau.',
  400: 'Dữ liệu gửi lên chưa hợp lệ.',
  401: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
  403: 'Bạn không có quyền thực hiện thao tác này.',
  404: 'Không tìm thấy dữ liệu yêu cầu.',
  409: 'Dữ liệu bị xung đột với trạng thái hiện tại.',
  429: 'Bạn thao tác quá nhanh. Vui lòng thử lại sau ít phút.',
}

let onUnauthorized = null
export const setUnauthorizedHandler = (fn) => {
  onUnauthorized = fn
}

let refreshInFlight = null
async function refreshSession() {
  const refreshToken = session.getRefreshToken()
  if (!refreshToken) return false
  if (!refreshInFlight) {
    refreshInFlight = fetch(`${BASE}/api/auth/refresh`, {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    })
      .then(async (res) => {
        if (!res.ok) return false
        const result = await res.json()
        session.save({ ...result, user: session.getUser() })
        return true
      })
      .catch(() => false)
      .finally(() => {
        refreshInFlight = null
      })
  }
  return refreshInFlight
}

async function request(method, path, { body, query, auth = true, signal, retried = false } = {}) {
  const url = new URL(`${BASE}${path}`)
  for (const [k, v] of Object.entries(query || {})) {
    if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, v)
  }
  const token = auth ? session.getToken() : null
  const headers = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (token) headers.Authorization = `Bearer ${token}`

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)
  if (signal) signal.addEventListener('abort', () => controller.abort(), { once: true })

  let res
  try {
    res = await fetch(url, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    })
  } catch (e) {
    if (signal?.aborted) throw e // bị hủy chủ động: để nơi gọi bỏ qua
    throw new ApiError(0, DEFAULT_MESSAGE[0])
  } finally {
    clearTimeout(timer)
  }

  if (res.status === 204) return null
  let data = null
  try {
    data = await res.json()
  } catch {
    /* body rỗng hoặc không phải JSON */
  }

  if (res.status === 401 && auth && token && !retried && (await refreshSession())) {
    return request(method, path, { body, query, auth, signal, retried: true })
  }
  if (!res.ok) {
    if (res.status === 401 && token && onUnauthorized) onUnauthorized()
    throw new ApiError(
      res.status,
      data?.message || DEFAULT_MESSAGE[res.status] || `Máy chủ trả về lỗi ${res.status}.`,
      data?.errors || {},
    )
  }
  return data
}

export const api = {
  register: (b) => request('POST', '/api/auth/register', { body: b, auth: false }),
  login: (b) => request('POST', '/api/auth/login', { body: b, auth: false }),
  me: () => request('GET', '/api/me'),
  updateProfile: (b) => request('PUT', '/api/me/profile', { body: b }),
  plans: (query, signal) => request('GET', '/api/plans', { query, auth: false, signal }),
  currentMembership: () => request('GET', '/api/memberships/current'),
  registerMembership: (b) => request('POST', '/api/memberships', { body: b }),
  purchases: () => request('GET', '/api/memberships/purchases'),
  pts: (query, signal) => request('GET', '/api/pts', { query, signal }),
  ptSchedules: (ptId, from, to, signal) =>
    request('GET', `/api/pts/${ptId}/schedules`, { query: { from, to }, signal }),
  ptSchedule: (from, to) => request('GET', '/api/pt/schedules', { query: { from, to } }),
  updatePtSchedule: (slots, from, to) =>
    request('PUT', '/api/pt/schedules', { query: { from, to }, body: { slots } }),
  updatePtAvatar: (avatar) => request('PUT', '/api/pt/profile/avatar', { body: { avatar } }),
  bookings: () => request('GET', '/api/bookings'),
  ptBookings: () => request('GET', '/api/bookings/pt'),
  createBooking: (body) => request('POST', '/api/bookings', { body }),
  createBookingsBatch: (body) => request('POST', '/api/bookings/batch', { body }),
  cancelBooking: (bookingId) => request('DELETE', `/api/bookings/${bookingId}`),
  confirmBooking: (bookingId, body) =>
    request('POST', `/api/bookings/${bookingId}/confirm`, { body }),
  rejectBooking: (bookingId, body) =>
    request('POST', `/api/bookings/${bookingId}/reject`, { body }),
  completeBooking: (bookingId) =>
    request('POST', `/api/bookings/${bookingId}/complete`, { body: {} }),
  staffBookings: () => request('GET', '/api/staff/bookings'),
  cancelStaffBooking: (bookingId, reason) =>
    request('PUT', `/api/staff/bookings/${bookingId}/cancel`, { body: { reason } }),
  updateAdminPtStatus: (ptId, active) =>
    request('PUT', `/api/admin/pts/${ptId}/status`, { body: { active } }),
  createAdminPt: (body) => request('POST', '/api/admin/pts', { body }),
  // --- API MỚI CHO STAFF / ADMIN DASHBOARD ---
  adminPlans: () => request('GET', '/api/admin/plans'),
  createAdminPlan: (body) => request('POST', '/api/admin/plans', { body }),
  updateAdminPlan: (id, body) => request('PUT', `/api/admin/plans/${id}`, { body }),
  updateAdminPlanStatus: (id, isActive) =>
    request('PUT', `/api/admin/plans/${id}/status`, { body: { isActive } }),
  adminEmployees: () => request('GET', '/api/admin/employees'),
  saveAdminEmployee: (body) => request('POST', '/api/admin/employees', { body }),
  updateAdminEmployee: (id, body) => request('PUT', `/api/admin/employees/${id}`, { body }),
  adminPayroll: (month) => request('GET', '/api/admin/payroll', { query: { month } }),
  saveAdminPayroll: (body) => request('POST', '/api/admin/payroll', { body }),
  feedbackMessages: () => request('GET', '/api/feedback/messages'),
  sendFeedbackMessage: (content) =>
    request('POST', '/api/feedback/messages', { body: { content } }),
  staffFeedbackThreads: (role) =>
    request('GET', '/api/staff/feedback/threads', { query: { role } }),
  staffFeedbackMessages: (accountId) =>
    request('GET', `/api/staff/feedback/threads/${accountId}/messages`),
  sendStaffFeedbackReply: (accountId, content) =>
    request('POST', `/api/staff/feedback/threads/${accountId}/messages`, { body: { content } }),
  staffPts: () => request('GET', '/api/staff/pts'),
  updateStaffPtStatus: (ptId, status) =>
    request('PUT', `/api/staff/pts/${ptId}/status`, { body: { status } }),
  staffPermissions: () => request('GET', '/api/staff/permissions'),
  staffMembers: () => request('GET', '/api/staff/members'),
  createStaffMember: (body) => request('POST', '/api/staff/members', { body }),
  updateStaffMemberStatus: (memberId, status) =>
    request('PUT', `/api/staff/members/${memberId}/status`, { body: { status } }),
  updateStaffMember: (memberId, body) => request('PUT', `/api/staff/members/${memberId}`, { body }),
  adminStaff: () => request('GET', '/api/admin/staff'),
  createAdminStaff: (body) => request('POST', '/api/admin/staff', { body }),
  updateAdminStaffStatus: (id, status) =>
    request('PUT', `/api/admin/staff/${id}/status`, { body: { status } }),
  updateAdminStaffPermissions: (id, permissions) =>
    request('PUT', `/api/admin/staff/${id}/permissions`, { body: { permissions } }),
  updateAdminStaff: (id, body) => request('PUT', `/api/admin/staff/${id}`, { body }),
  adminMembers: () => request('GET', '/api/staff/members'),
  deleteAdminMember: (id) => request('DELETE', `/api/admin/members/${id}`),
  // --- THANH TOÁN & HÓA ĐƠN (MỨC 1) ---
  staffPayments: (status) =>
    request('GET', '/api/staff/payments', { query: status ? { status } : {} }),
  confirmStaffPayment: (invoiceId, password) => request('PUT', `/api/staff/payments/${invoiceId}/confirm`, { body: { password } }),
  refundStaffPayment: (invoiceId, reason) =>
    request('PUT', `/api/staff/payments/${invoiceId}/refund`, { body: { reason } }),
}
