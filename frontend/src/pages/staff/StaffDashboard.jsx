import { useMemo, useState, useEffect, useCallback } from 'react'
import { useAuth } from '../../context/AuthContext'
import { api } from '../../services/http'
import { fmtDate } from '../../utils/datetime'

const TABS = [
  ['overview', 'Tổng quan'],
  ['members', 'Hội viên'],
  ['pts', 'Huấn luyện viên'],
  ['bookings', 'Booking'],
  ['payments', 'Thu phí & Hóa đơn'],
  ['feedback', 'Phản ánh dịch vụ'],
]

const money = (n) => `${Number(n || 0).toLocaleString('vi-VN')} ₫`

const statusLabel = (s) =>
  ({
    ACTIVE: 'Đang hoạt động',
    LOCKED: 'Đã khóa',
    PENDING: 'Chờ duyệt',
    APPROVED: 'Đã duyệt',
    REJECTED: 'Từ chối',
    CONFIRMED: 'Đã xác nhận',
    COMPLETED: 'Hoàn thành',
    CANCELLED: 'Đã hủy',
    REJECTED_BOOKING: 'Bị từ chối',
    INACTIVE: 'Ngừng áp dụng',
  })[s] || s

function downloadCSV(rows, filename) {
  const csv =
    '\uFEFF' +
    rows
      .map((row) => row.map((v) => `"${String(v ?? '').replaceAll('"', '""')}"`).join(','))
      .join('\n')
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }))
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

const panel =
  'rounded-2xl border border-slate-800 bg-slate-900/90 p-5 shadow-xl shadow-black/20 backdrop-blur-sm'
const button = 'rounded-xl px-3.5 py-2 text-sm font-semibold transition active:scale-[0.98]'
const primary = `${button} bg-emerald-500 text-slate-950 font-bold hover:bg-emerald-400 shadow-lg shadow-emerald-500/20`
const secondary = `${button} border border-slate-700 bg-slate-800/80 text-slate-200 hover:bg-slate-700 hover:text-white`
const input =
  'w-full rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2 text-sm text-slate-100 placeholder-slate-500 outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition'

export default function StaffDashboard() {
  const { user, logout } = useAuth()

  // --- DỮ LIỆU ĐỒNG BỘ 100% TỪ API BACKEND (KHÔNG FALLBACK SANG MOCK DATA) ---
  const [dbMembers, setDbMembers] = useState([])
  const [dbPTs, setDbPTs] = useState([])
  const [dbBookings, setDbBookings] = useState([])
  const [permissions, setPermissions] = useState([])
  const [isLoadingApi, setIsLoadingApi] = useState(true)

  const reloadData = async () => {
    setIsLoadingApi(true)
    try {
      const results = await Promise.allSettled([
        api.staffMembers(),
        api.staffPts(),
        api.staffBookings(),
        api.staffPermissions().catch(() => null),
      ])
      if (results[0].status === 'fulfilled' && Array.isArray(results[0].value)) {
        setDbMembers(results[0].value)
      } else {
        setDbMembers([])
      }
      if (results[1].status === 'fulfilled' && Array.isArray(results[1].value)) {
        setDbPTs(results[1].value)
      } else {
        setDbPTs([])
      }
      if (results[2].status === 'fulfilled' && Array.isArray(results[2].value)) {
        setDbBookings(results[2].value)
      } else {
        setDbBookings([])
      }
      if (results[3].status === 'fulfilled' && Array.isArray(results[3].value)) {
        setPermissions(results[3].value)
      }
      // Nạp luồng phản ánh từ Hội viên và PT
      const [mThreads, pThreads] = await Promise.all([
        api.staffFeedbackThreads('MEMBER').catch(() => []),
        api.staffFeedbackThreads('PT').catch(() => []),
      ])
      setMemberThreads(Array.isArray(mThreads) ? mThreads : [])
      setPtThreads(Array.isArray(pThreads) ? pThreads : [])
    } catch (e) {
      console.error('Lỗi khi nạp dữ liệu Staff Dashboard từ API:', e)
    } finally {
      setIsLoadingApi(false)
    }
  }

  useEffect(() => {
    reloadData()
  }, [])

  // Nạp quyền từ server (nếu chưa nạp xong thì đọc từ user.permissions đã xác thực)
  const staffPerms = useMemo(() => {
    if (permissions && permissions.length > 0) return permissions
    if (user?.permissions && Array.isArray(user.permissions)) return user.permissions
    return []
  }, [permissions, user])

  const [tab, setTab] = useState('overview')
  const allowedTabs = useMemo(() => {
    return TABS.filter(([key]) => {
      if (key === 'overview') return true
      if (key === 'feedback') return true
      if (key === 'payments') return true
      if (user?.role === 'ADMIN') return true
      return staffPerms.includes(key)
    })
  }, [staffPerms, user])

  const canExportReports =
    user?.role === 'ADMIN' || staffPerms.includes('reports') || staffPerms.includes('bookings')

  const [search, setSearch] = useState('')
  const [bookingStatus, setBookingStatus] = useState('ALL')
  // Quản lý hóa đơn & thu phí (Mức 1)
  const [payments, setPayments] = useState([])
  const [loadingPayments, setLoadingPayments] = useState(false)
  const [paymentFilter, setPaymentFilter] = useState('ALL')
  const [paymentSearch, setPaymentSearch] = useState('')
  const [refundModal, setRefundModal] = useState(null)
  const [refundReason, setRefundReason] = useState('')
  const [confirmModal, setConfirmModal] = useState(null)
  const [confirmPassword, setConfirmPassword] = useState('')
  const [confirmError, setConfirmError] = useState('')
  const [paymentActionLoading, setPaymentActionLoading] = useState(false)
  // Popup thông báo thu tiền thành công (thay cho alert của trình duyệt)
  const [paymentSuccess, setPaymentSuccess] = useState(null)

  const loadPayments = useCallback(async () => {
    setLoadingPayments(true)
    try {
      const res = await api.staffPayments()
      setPayments(Array.isArray(res) ? res : [])
    } catch (err) {
      console.error('Không tải được danh sách thanh toán:', err)
    } finally {
      setLoadingPayments(false)
    }
  }, [])

  useEffect(() => {
    if (tab === 'payments') {
      loadPayments()
    }
  }, [tab, loadPayments])

  const handleOpenConfirmModal = (inv) => {
    setConfirmModal(inv)
    setConfirmPassword('')
    setConfirmError('')
  }

  const handleConfirmPaymentSubmit = async (e) => {
    if (e) e.preventDefault()
    if (!confirmModal) return
    if (!confirmPassword.trim()) {
      setConfirmError('Vui lòng nhập mật khẩu tài khoản của bạn để xác nhận thu tiền.')
      return
    }
    setPaymentActionLoading(true)
    setConfirmError('')
    try {
      await api.confirmStaffPayment(confirmModal.id, confirmPassword)
      setPaymentSuccess({
        code: confirmModal.code,
        memberName: confirmModal.memberName,
        planName: confirmModal.planName,
        amount: confirmModal.amount,
      })
      setConfirmModal(null)
      setConfirmPassword('')
      await loadPayments()
    } catch (err) {
      setConfirmError(err.message || 'Mật khẩu không chính xác hoặc lỗi hệ thống.')
    } finally {
      setPaymentActionLoading(false)
    }
  }

  const handleRefundPayment = async () => {
    if (!refundModal) return
    setPaymentActionLoading(true)
    try {
      await api.refundStaffPayment(
        refundModal.id,
        refundReason || 'Hoàn tiền tại quầy theo yêu cầu',
      )
      alert(`Đã hoàn tiền cho hóa đơn ${refundModal.code}! Gói tập tương ứng đã được hủy.`)
      setRefundModal(null)
      setRefundReason('')
      await loadPayments()
    } catch (err) {
      alert(`Lỗi hoàn tiền: ${err.message || 'Không thể hoàn tiền'}`)
    } finally {
      setPaymentActionLoading(false)
    }
  }

  const [feedbackRoleTab, setFeedbackRoleTab] = useState('MEMBER')
  const [memberThreads, setMemberThreads] = useState([])
  const [ptThreads, setPtThreads] = useState([])
  const [activeThread, setActiveThread] = useState(null)
  const [threadMessages, setThreadMessages] = useState([])
  const [replyContent, setReplyContent] = useState('')
  const [isSendingReply, setIsSendingReply] = useState(false)
  const [isLoadingMessages, setIsLoadingMessages] = useState(false)
  const [feedbackSearch, setFeedbackSearch] = useState('')
  const [notice, setNotice] = useState(null) // { text: string, isError: boolean }

  const notify = (text, isError = false) => {
    setNotice({ text, isError })
    window.setTimeout(() => setNotice(null), 3000)
  }

  const handleLogout = () => {
    logout()
    window.location.assign('/login')
  }

  const activeMembersCount = dbMembers.filter((m) => m.status === 'ACTIVE').length
  const pendingBookingsCount = dbBookings.filter((b) => b.status === 'PENDING').length

  const filteredMembers = useMemo(
    () =>
      dbMembers.filter((m) =>
        `${m.name || m.fullName || ''} ${m.email || ''} ${m.phone || ''} ${m.id || ''}`
          .toLowerCase()
          .includes(search.toLowerCase()),
      ),
    [dbMembers, search],
  )

  const filteredPTs = useMemo(
    () =>
      dbPTs.filter((pt) =>
        `${pt.name || pt.fullName || ''} ${(pt.specialties || []).join(' ')}`
          .toLowerCase()
          .includes(search.toLowerCase()),
      ),
    [dbPTs, search],
  )
  const filteredBookings = useMemo(
    () =>
      dbBookings
        .filter((b) => {
          const matchesText = `${b.id || ''} ${b.memberName || ''} ${b.ptName || ''}`
            .toLowerCase()
            .includes(search.toLowerCase())
          return matchesText && (bookingStatus === 'ALL' || b.status === bookingStatus)
        })
        .sort((a, b) =>
          `${b.date || ''}${b.start || ''}`.localeCompare(`${a.date || ''}${a.start || ''}`),
        ),
    [dbBookings, search, bookingStatus],
  )

  // --- CÁC THAO TÁC GHI DỮ LIỆU: BẢO LƯU LỖI SERVER, TUYỆT ĐỐI KHÔNG GHI ÂM THẦM VÀO LOCALSTORAGE ---

  const handleUpdatePtStatus = async (ptId, nextStatus) => {
    try {
      await api.updateStaffPtStatus(Number(ptId), nextStatus)
      setDbPTs((prev) => prev.map((p) => (p.id === ptId ? { ...p, status: nextStatus } : p)))
      notify('Đã cập nhật trạng thái PT trên máy chủ thành công.')
    } catch (err) {
      notify(
        'Lỗi cập nhật PT: ' + (err.message || 'Không thể cập nhật trạng thái PT trên máy chủ.'),
        true,
      )
    }
  }
  const cancelBookingAsStaff = async (booking, reason) => {
    try {
      await api.cancelStaffBooking(Number(booking.id), reason)
      setDbBookings((prev) =>
        prev.map((b) =>
          b.id === booking.id ? { ...b, status: 'CANCELLED', cancelReason: reason } : b,
        ),
      )
      notify('Đã hủy booking trên máy chủ thành công.')
    } catch (error) {
      notify('Lỗi hủy booking: ' + (error.message || 'Không thể hủy booking trên máy chủ.'), true)
    }
  }
  const selectThread = async (thread) => {
    setActiveThread(thread)
    setIsLoadingMessages(true)
    try {
      const msgs = await api.staffFeedbackMessages(thread.accountId)
      setThreadMessages(Array.isArray(msgs) ? msgs : [])
    } catch (e) {
      notify('Lỗi tải tin nhắn: ' + (e.message || 'Không thể tải tin nhắn.'), true)
    } finally {
      setIsLoadingMessages(false)
    }
  }

  const handleSendReply = async (e) => {
    e.preventDefault()
    if (!replyContent.trim() || !activeThread || isSendingReply) return

    const text = replyContent.trim()
    setReplyContent('')
    setIsSendingReply(true)
    try {
      const saved = await api.sendStaffFeedbackReply(activeThread.accountId, text)
      setThreadMessages((prev) => [...prev, saved])
      const updater = (list) =>
        list.map((t) =>
          t.accountId === activeThread.accountId
            ? { ...t, lastMessage: text, lastMessageAt: new Date().toISOString() }
            : t,
        )
      setMemberThreads(updater)
      setPtThreads(updater)
      notify('Đã gửi phản hồi thành công.')
    } catch (err) {
      notify('Lỗi gửi phản hồi: ' + (err.message || 'Thao tác chưa được gửi.'), true)
    } finally {
      setIsSendingReply(false)
    }
  }

  const currentThreads = (feedbackRoleTab === 'MEMBER' ? memberThreads : ptThreads).filter((t) =>
    `${t.name || ''} ${t.email || ''} ${t.phone || ''} ${t.lastMessage || ''}`
      .toLowerCase()
      .includes(feedbackSearch.toLowerCase()),
  )

  const exportBookings = () =>
    downloadCSV(
      [
        ['Mã booking', 'Hội viên', 'PT', 'Ngày', 'Bắt đầu', 'Kết thúc', 'Trạng thái', 'Ghi chú'],
        ...filteredBookings.map((b) => [
          b.id,
          b.memberName,
          b.ptName,
          b.date,
          b.start,
          b.end,
          statusLabel(b.status),
          b.note,
        ]),
      ],
      'fithub-bookings.csv',
    )

  return (
    <main className="min-h-screen bg-slate-950 p-4 text-slate-100 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        {/* Header điều hành */}
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900/90 p-4 shadow-xl">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500 font-black text-slate-950 shadow-md shadow-emerald-500/30">
              ⚡
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xl font-black tracking-tight text-white">
                  fithub<span className="text-emerald-400">.</span>
                </span>
                <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-0.5 text-sm font-bold text-emerald-400">
                  STAFF WORKSPACE
                </span>
              </div>
              <p className="text-sm font-medium text-slate-400">
                {user
                  ? `Nhân viên: ${user.fullName || user.email} (${user.email}) · Quyền server: ${staffPerms.join(', ') || 'Mặc định'}`
                  : 'Khu vực quản lý vận hành trung tâm'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={reloadData} className={secondary} title="Nạp lại dữ liệu từ máy chủ">
              ↻ Làm mới
            </button>
            <button onClick={handleLogout} className={secondary} title="Đăng xuất khỏi hệ thống">
              Đăng xuất
            </button>
          </div>
        </header>

        {/* Tiêu đề phân hệ */}
        <div>
          <p className="text-sm font-bold tracking-[.2em] text-emerald-400">
            FITHUB CENTER · STAFF SPACE
          </p>
          <h1 className="mt-1 text-3xl font-black tracking-tight text-white">Quản lý vận hành</h1>
        </div>

        {/* Thanh điều hướng Tabs */}
        <nav className="flex flex-wrap gap-2 rounded-2xl border border-slate-800 bg-slate-900/90 p-2 shadow-lg">
          {allowedTabs.map(([key, label]) => (
            <button
              key={key}
              onClick={() => {
                setTab(key)
                setSearch('')
              }}
              className={`${button} ${
                tab === key
                  ? 'bg-emerald-500 text-slate-950 font-bold shadow-md shadow-emerald-500/20'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              {label}
            </button>
          ))}
        </nav>

        {/* TAB 1: TỔNG QUAN */}
        {tab === 'overview' && (
          <>
            <section className="grid gap-4 sm:grid-cols-3">
              {[
                ['Tổng hội viên', dbMembers.length, 'Tài khoản máy chủ', 'emerald'],
                ['Hội viên hoạt động', activeMembersCount, 'Có thể sử dụng dịch vụ', 'emerald'],
                ['Booking chờ xử lý', pendingBookingsCount, 'Yêu cầu đặt lịch mới', 'sky'],
              ].map(([label, value, hint, tone]) => (
                <article className={panel} key={label}>
                  <p className="text-sm font-medium text-slate-400">{label}</p>
                  <strong className="mt-2 block text-3xl font-black text-white">
                    {isLoadingApi ? '…' : value}
                  </strong>
                  <span
                    className={`mt-2 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-sm font-semibold ${
                      tone === 'amber'
                        ? 'border border-amber-500/30 bg-amber-500/10 text-amber-400'
                        : tone === 'sky'
                          ? 'border border-sky-500/30 bg-sky-500/10 text-sky-400'
                          : 'border border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                    }`}
                  >
                    ● {hint}
                  </span>
                </article>
              ))}
            </section>

            <section className="grid gap-4 lg:grid-cols-2">
              <article className={panel}>
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <h2 className="font-bold text-white text-lg">Booking mới nhất</h2>
                  <span className="text-sm text-slate-400">5 lịch gần nhất</span>
                </div>
                <div className="mt-4 space-y-3">
                  {isLoadingApi ? (
                    <p className="py-6 text-center text-sm text-slate-400">
                      Đang tải lịch đặt từ máy chủ…
                    </p>
                  ) : dbBookings.length === 0 ? (
                    <p className="py-6 text-center text-sm text-slate-400">
                      Chưa có lịch đặt phòng / PT nào trên máy chủ.
                    </p>
                  ) : (
                    [...dbBookings]
                      .sort((a, b) =>
                        `${b.date || ''}${b.start || ''}`.localeCompare(
                          `${a.date || ''}${a.start || ''}`,
                        ),
                      )
                      .slice(0, 5)
                      .map((b) => (
                        <div
                          className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/60 pb-3"
                          key={b.id}
                        >
                          <div>
                            <p className="text-sm font-semibold text-white">
                              {b.memberName}{' '}
                              <span className="text-slate-400">· HLV {b.ptName}</span>
                            </p>
                            <p className="text-sm text-slate-400">
                              📅 {fmtDate(b.date)} · ⏰ {b.start}–{b.end}
                            </p>
                          </div>
                          <span
                            className={`rounded-full px-2.5 py-1 text-sm font-semibold ${
                              b.status === 'CONFIRMED' || b.status === 'APPROVED'
                                ? 'border border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                                : b.status === 'PENDING'
                                  ? 'border border-amber-500/30 bg-amber-500/10 text-amber-400'
                                  : 'border border-slate-700 bg-slate-800 text-slate-400'
                            }`}
                          >
                            {statusLabel(b.status)}
                          </span>
                        </div>
                      ))
                  )}
                </div>
              </article>

              <article className={panel}>
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <h2 className="font-bold text-white text-lg">Hội viên mới nhất</h2>
                  <span className="text-sm text-slate-400">5 tài khoản gần nhất</span>
                </div>
                <div className="mt-4 space-y-3">
                  {isLoadingApi ? (
                    <p className="py-6 text-center text-sm text-slate-400">
                      Đang tải danh sách hội viên…
                    </p>
                  ) : dbMembers.length === 0 ? (
                    <p className="py-6 text-center text-sm text-slate-400">
                      Chưa có hội viên nào trên máy chủ.
                    </p>
                  ) : (
                    [...dbMembers].slice(0, 5).map((m) => (
                      <div
                        className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/60 pb-3"
                        key={m.id}
                      >
                        <div>
                          <p className="text-sm font-semibold text-white">{m.name || m.fullName}</p>
                          <p className="text-sm text-slate-400">
                            {m.email} · {m.phone || 'Chưa có SĐT'}
                          </p>
                        </div>
                        <span
                          className={`rounded-full px-2.5 py-1 text-sm font-semibold ${
                            m.status === 'ACTIVE'
                              ? 'border border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                              : 'border border-rose-500/30 bg-rose-500/10 text-rose-400'
                          }`}
                        >
                          {statusLabel(m.status)}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </article>
            </section>
          </>
        )}

        {/* CÁC TAB KHÁC */}
        {tab !== 'overview' && (
          <section className={panel}>
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
              <div>
                <h1 className="text-xl font-bold text-white">
                  {TABS.find(([key]) => key === tab)?.[1]}
                </h1>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  className={`${input} min-w-56`}
                  placeholder="🔍 Tìm kiếm nhanh..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                {tab === 'bookings' && canExportReports && (
                  <button className={secondary} onClick={exportBookings}>
                    ↓ Xuất CSV / Excel
                  </button>
                )}
              </div>
            </div>

            {/* TAB HỘI VIÊN */}
            {tab === 'members' && (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-800 text-sm font-semibold uppercase text-slate-400">
                      <th className="p-3">Hội viên</th>
                      <th>Email</th>
                      <th>Điện thoại</th>
                      <th>Ngày tham gia</th>
                      <th>Trạng thái</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredMembers.map((m) => (
                      <tr
                        className="border-b border-slate-800/60 hover:bg-slate-800/30 transition"
                        key={m.id}
                      >
                        <td className="p-3">
                          <strong className="text-white">{m.name || m.fullName}</strong>
                          <p className="text-sm font-mono text-slate-400">#{m.id}</p>
                        </td>
                        <td className="text-slate-300">{m.email}</td>
                        <td className="text-slate-300">{m.phone || '—'}</td>
                        <td className="text-slate-400">
                          {m.createdAt
                            ? fmtDate(m.createdAt)
                            : m.joinedAt
                              ? fmtDate(m.joinedAt)
                              : '—'}
                        </td>
                        <td>
                          <span
                            className={`rounded-full px-2.5 py-1 text-sm font-semibold ${
                              m.status === 'ACTIVE'
                                ? 'border border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                                : 'border border-rose-500/30 bg-rose-500/10 text-rose-400'
                            }`}
                          >
                            {statusLabel(m.status)}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {isLoadingApi ? (
                  <p className="py-12 text-center text-sm text-slate-400">
                    Đang tải dữ liệu hội viên từ máy chủ…
                  </p>
                ) : dbMembers.length === 0 ? (
                  <div className="py-12 text-center">
                    <p className="text-base font-semibold text-slate-300">
                      Chưa có dữ liệu hội viên trên máy chủ
                    </p>
                  </div>
                ) : filteredMembers.length === 0 ? (
                  <p className="py-12 text-center text-sm text-slate-400">
                    Không tìm thấy hội viên nào phù hợp với từ khóa.
                  </p>
                ) : null}
              </div>
            )}

            {/* TAB HUẤN LUYỆN VIÊN */}
            {tab === 'pts' && (
              <div className="grid gap-4 md:grid-cols-2">
                {filteredPTs.map((pt) => {
                  const status = pt.status || 'PENDING'
                  const ptName = pt.fullName || pt.name || 'HLV'
                  return (
                    <article
                      className="rounded-xl border border-slate-800 bg-slate-950/60 p-5"
                      key={pt.id}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 className="text-lg font-bold text-white">{ptName}</h3>
                          <p className="text-sm text-emerald-400 font-medium">
                            {pt.experienceYears || pt.experience || 0} năm kinh nghiệm ·{' '}
                            {(pt.specialties || []).join(', ') || 'Chưa cập nhật'}
                          </p>
                          <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                            {pt.bio || 'Chưa có thông tin mô tả.'}
                          </p>
                          <p className="mt-2 text-sm text-slate-400">
                            Email: <span className="text-slate-300">{pt.email}</span> · SĐT:{' '}
                            <span className="text-slate-300">{pt.phone || '—'}</span>
                          </p>
                          <p className="mt-2 text-sm text-slate-400">
                            Lịch đặt:{' '}
                            <strong className="text-white">
                              {dbBookings.filter((b) => b.ptId === pt.id).length}
                            </strong>{' '}
                            · Hoàn thành:{' '}
                            <strong className="text-white">
                              {
                                dbBookings.filter(
                                  (b) => b.ptId === pt.id && b.status === 'COMPLETED',
                                ).length
                              }
                            </strong>
                          </p>
                        </div>
                        <span
                          className={`rounded-full px-2.5 py-1 text-sm font-semibold ${
                            status === 'APPROVED' || status === 'ACTIVE'
                              ? 'border border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                              : status === 'PENDING'
                                ? 'border border-amber-500/30 bg-amber-500/10 text-amber-400'
                                : 'border border-slate-700 bg-slate-800 text-slate-400'
                          }`}
                        >
                          {statusLabel(status)}
                        </span>
                      </div>
                      <div className="mt-4 flex flex-wrap gap-2 pt-3 border-t border-slate-800">
                        {status !== 'APPROVED' && status !== 'ACTIVE' && (
                          <button
                            className={primary}
                            onClick={() => handleUpdatePtStatus(pt.id, 'ACTIVE')}
                          >
                            Duyệt hồ sơ
                          </button>
                        )}
                        {(status === 'APPROVED' || status === 'ACTIVE') && (
                          <button
                            className={secondary}
                            onClick={() => handleUpdatePtStatus(pt.id, 'INACTIVE')}
                          >
                            Tạm ngưng
                          </button>
                        )}
                        {status === 'INACTIVE' && (
                          <button
                            className={primary}
                            onClick={() => handleUpdatePtStatus(pt.id, 'ACTIVE')}
                          >
                            Kích hoạt
                          </button>
                        )}
                      </div>
                    </article>
                  )
                })}
                {isLoadingApi ? (
                  <p className="col-span-2 py-12 text-center text-sm text-slate-400">
                    Đang tải danh sách huấn luyện viên…
                  </p>
                ) : dbPTs.length === 0 ? (
                  <div className="col-span-2 py-12 text-center">
                    <p className="text-base font-semibold text-slate-300">
                      Chưa có dữ liệu huấn luyện viên trên máy chủ
                    </p>
                  </div>
                ) : filteredPTs.length === 0 ? (
                  <p className="col-span-2 py-12 text-center text-sm text-slate-400">
                    Không tìm thấy huấn luyện viên phù hợp.
                  </p>
                ) : null}
              </div>
            )}
            {/* TAB BOOKINGS */}
            {tab === 'bookings' && (
              <>
                <div className="mb-4 flex flex-wrap gap-2">
                  {['ALL', 'PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED', 'REJECTED'].map(
                    (s) => (
                      <button
                        key={s}
                        className={`${button} ${
                          bookingStatus === s
                            ? 'bg-emerald-500 text-slate-950 font-bold shadow-md shadow-emerald-500/20'
                            : 'bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700'
                        }`}
                        onClick={() => setBookingStatus(s)}
                      >
                        {s === 'ALL' ? 'Tất cả' : statusLabel(s)}
                      </button>
                    ),
                  )}
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[850px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-800 text-sm font-semibold uppercase text-slate-400">
                        <th className="p-3">Mã booking</th>
                        <th>Hội viên</th>
                        <th>PT</th>
                        <th>Ngày / giờ</th>
                        <th>Trạng thái</th>
                        <th>Thao tác Staff</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredBookings.map((b) => (
                        <tr
                          className="border-b border-slate-800/60 hover:bg-slate-800/30 transition"
                          key={b.id}
                        >
                          <td className="p-3 font-mono text-sm text-slate-400">#{b.id}</td>
                          <td className="font-semibold text-white">{b.memberName}</td>
                          <td className="text-slate-300">{b.ptName}</td>
                          <td>
                            <p className="text-white">{fmtDate(b.date)}</p>
                            <p className="text-sm text-emerald-400">
                              {b.start}–{b.end}
                            </p>
                          </td>
                          <td>
                            <span
                              className={`rounded-full px-2.5 py-1 text-sm font-semibold ${
                                b.status === 'CONFIRMED' || b.status === 'APPROVED'
                                  ? 'border border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                                  : b.status === 'PENDING'
                                    ? 'border border-amber-500/30 bg-amber-500/10 text-amber-400'
                                    : b.status === 'COMPLETED'
                                      ? 'border border-sky-500/30 bg-sky-500/10 text-sky-400'
                                      : 'border border-rose-500/30 bg-rose-500/10 text-rose-400'
                              }`}
                            >
                              {statusLabel(b.status)}
                            </span>
                          </td>
                          <td>
                            {['PENDING', 'CONFIRMED'].includes(b.status) ? (
                              <button
                                className={`${button} border border-rose-500/30 bg-rose-500/10 text-rose-400 hover:bg-rose-500/20`}
                                onClick={() => {
                                  const reason = window.prompt('Lý do Staff hủy booking:')
                                  if (reason?.trim()) cancelBookingAsStaff(b, reason.trim())
                                }}
                              >
                                Hủy booking
                              </button>
                            ) : (
                              <span className="text-sm text-slate-500">Không có thao tác</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {isLoadingApi ? (
                    <p className="py-12 text-center text-sm text-slate-400">
                      Đang tải lịch đặt phòng / PT từ máy chủ…
                    </p>
                  ) : dbBookings.length === 0 ? (
                    <div className="py-12 text-center">
                      <p className="text-base font-semibold text-slate-300">
                        Chưa có dữ liệu lịch đặt phòng / PT trên máy chủ
                      </p>
                    </div>
                  ) : filteredBookings.length === 0 ? (
                    <p className="py-12 text-center text-sm text-slate-400">
                      Không có booking nào phù hợp với bộ lọc.
                    </p>
                  ) : null}
                </div>
              </>
            )}
          </section>
        )}

        {/* TAB PHẢN ÁNH DỊCH VỤ - PHÂN BIỆT RÕ 2 KHU VỰC: HỘI VIÊN VÀ PT */}
        {tab === 'payments' &&
          (() => {
            const visiblePayments = payments.filter((p) => {
              const matchStatus = paymentFilter === 'ALL' || p.status === paymentFilter
              const matchQuery =
                !paymentSearch.trim() ||
                `${p.code} ${p.memberName} ${p.memberPhone} ${p.planName}`
                  .toLowerCase()
                  .includes(paymentSearch.toLowerCase())
              return matchStatus && matchQuery
            })
            const pendingCount = payments.filter((p) => p.status === 'PENDING').length
            const pendingTotal = payments
              .filter((p) => p.status === 'PENDING')
              .reduce((s, p) => s + Number(p.amount || 0), 0)
            const paidTotal = payments
              .filter((p) => p.status === 'PAID')
              .reduce((s, p) => s + Number(p.amount || 0), 0)
            const refundedTotal = payments
              .filter((p) => p.status === 'REFUNDED')
              .reduce((s, p) => s + Number(p.amount || 0), 0)

            return (
              <div className="space-y-6">
                {/* Thẻ thống kê nhanh */}
                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-5">
                    <p className="text-sm font-bold tracking-wider text-amber-400">
                      CHỜ THU TIỀN (PENDING)
                    </p>
                    <strong className="mt-2 block text-2xl font-black text-white">
                      {money(pendingTotal)}
                    </strong>
                    <p className="mt-1 text-sm text-amber-300">
                      {pendingCount} hóa đơn đang chờ lễ tân xác nhận
                    </p>
                  </div>
                  <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-5">
                    <p className="text-sm font-bold tracking-wider text-emerald-400">
                      ĐÃ THU THỰC TẾ (PAID)
                    </p>
                    <strong className="mt-2 block text-2xl font-black text-white">
                      {money(paidTotal)}
                    </strong>
                    <p className="mt-1 text-sm text-emerald-300">
                      Tổng doanh thu gói đã vào tài khoản
                    </p>
                  </div>
                  <div className="rounded-2xl border border-purple-500/30 bg-purple-500/10 p-5">
                    <p className="text-sm font-bold tracking-wider text-purple-400">
                      ĐÃ HOÀN TIỀN (REFUNDED)
                    </p>
                    <strong className="mt-2 block text-2xl font-black text-white">
                      {money(refundedTotal)}
                    </strong>
                    <p className="mt-1 text-sm text-purple-300">Tổng tiền đã hoàn trả cho khách</p>
                  </div>
                </div>

                {/* Bộ lọc & tìm kiếm */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-700 bg-slate-900 p-4">
                  <div className="flex flex-1 flex-wrap items-center gap-3 min-w-[280px]">
                    <input
                      type="text"
                      className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500"
                      placeholder="🔍 Tìm theo mã HĐ, tên hội viên, SĐT..."
                      value={paymentSearch}
                      onChange={(e) => setPaymentSearch(e.target.value)}
                    />
                    <select
                      className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                      value={paymentFilter}
                      onChange={(e) => setPaymentFilter(e.target.value)}
                    >
                      <option value="ALL">Tất cả trạng thái</option>
                      <option value="PENDING">Chờ thu tiền (PENDING)</option>
                      <option value="PAID">Đã thanh toán (PAID)</option>
                      <option value="REFUNDED">Đã hoàn tiền (REFUNDED)</option>
                      <option value="FAILED">Thất bại (FAILED)</option>
                    </select>
                  </div>
                  <button
                    className="btn-secondary text-sm px-3 py-2"
                    onClick={loadPayments}
                    disabled={loadingPayments}
                  >
                    {loadingPayments ? 'Đang tải…' : '🔄 Làm mới'}
                  </button>
                </div>

                {/* Bảng danh sách hóa đơn */}
                <div className="overflow-x-auto rounded-2xl border border-slate-700 bg-slate-900">
                  <table className="w-full text-left text-sm text-slate-200">
                    <thead className="border-b border-slate-700 bg-slate-950/60 text-sm text-slate-400">
                      <tr>
                        <th className="p-3">Mã HĐ</th>
                        <th>Hội viên</th>
                        <th>Gói tập</th>
                        <th>Số tiền</th>
                        <th>Phương thức</th>
                        <th>Ngày tạo</th>
                        <th>Trạng thái</th>
                        <th className="text-right p-3">Thao tác</th>
                      </tr>
                    </thead>
                    <tbody>
                      {visiblePayments.map((p) => {
                        const isPending = p.status === 'PENDING'
                        const isPaid = p.status === 'PAID'
                        const isRefunded = p.status === 'REFUNDED'
                        return (
                          <tr
                            key={p.id}
                            className="border-b border-slate-800 hover:bg-slate-800/40"
                          >
                            <td className="p-3 font-mono text-sm font-bold text-slate-300">
                              {p.code}
                            </td>
                            <td>
                              <strong className="block text-white">{p.memberName}</strong>
                              <span className="text-sm text-slate-400">{p.memberPhone || '—'}</span>
                            </td>
                            <td>{p.planName}</td>
                            <td className="font-semibold text-emerald-300">{money(p.amount)}</td>
                            <td>
                              <span className="text-sm text-slate-300">
                                {p.method === 'CASH'
                                  ? 'Tiền mặt'
                                  : p.method === 'TRANSFER'
                                    ? 'Chuyển khoản'
                                    : 'Ví/Thẻ'}
                              </span>
                            </td>
                            <td className="text-sm text-slate-400">
                              {p.createdDate || p.paidDate || '—'}
                            </td>
                            <td>
                              <span
                                className={`inline-block rounded-full px-2.5 py-0.5 text-sm font-semibold ${
                                  isPending
                                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                                    : isPaid
                                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                                      : isRefunded
                                        ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
                                        : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                                }`}
                              >
                                {isPending
                                  ? 'Chờ thu'
                                  : isPaid
                                    ? 'Đã thu'
                                    : isRefunded
                                      ? 'Đã hoàn'
                                      : 'Thất bại'}
                              </span>
                            </td>
                            <td className="p-3 text-right">
                              {isPending && (
                                <button
                                  className="rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-bold text-white hover:bg-emerald-500 transition"
                                  onClick={() => handleOpenConfirmModal(p)}
                                  disabled={paymentActionLoading}
                                >
                                  ✓ Xác nhận đã thu
                                </button>
                              )}
                              {isPaid && (
                                <button
                                  className="rounded-lg border border-rose-500/50 bg-rose-500/10 px-3 py-1.5 text-sm font-bold text-rose-300 hover:bg-rose-500/20 transition"
                                  onClick={() => {
                                    setRefundModal(p)
                                    setRefundReason('')
                                  }}
                                  disabled={paymentActionLoading}
                                >
                                  ↩ Hoàn tiền
                                </button>
                              )}
                              {!isPending && !isPaid && (
                                <span className="text-sm text-slate-500">—</span>
                              )}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                  {!visiblePayments.length && !loadingPayments && (
                    <p className="py-12 text-center text-sm text-slate-400">
                      Không tìm thấy giao dịch nào phù hợp.
                    </p>
                  )}
                </div>

                {/* Modal hoàn tiền */}
                {refundModal && (
                  <div className="fixed inset-0 z-[999] flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
                    <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl">
                      <h3 className="text-lg font-bold text-white">
                        Hoàn tiền hóa đơn {refundModal.code}
                      </h3>
                      <p className="mt-1 text-sm text-slate-400">
                        Hội viên: <strong className="text-white">{refundModal.memberName}</strong> •
                        Số tiền:{' '}
                        <strong className="text-rose-400">{money(refundModal.amount)}</strong>
                      </p>
                      <p className="mt-3 text-sm text-rose-300/90 leading-relaxed bg-rose-500/10 p-3 rounded-xl border border-rose-500/20">
                        ⚠️ Lưu ý: Khi hoàn tiền, gói tập <strong>{refundModal.planName}</strong> của
                        hội viên sẽ lập tức bị hủy bỏ (CANCELLED) và ghi nhận vào lịch sử kiểm toán
                        hệ thống.
                      </p>
                      <div className="mt-4">
                        <label className="block text-sm font-semibold text-slate-300 mb-1">
                          Lý do hoàn tiền:
                        </label>
                        <textarea
                          className="w-full rounded-xl border border-slate-700 bg-slate-950 p-2.5 text-sm text-white placeholder-slate-500"
                          rows="3"
                          placeholder="Nhập lý do khách yêu cầu hoàn tiền..."
                          value={refundReason}
                          onChange={(e) => setRefundReason(e.target.value)}
                        />
                      </div>
                      <div className="mt-6 flex justify-end gap-3">
                        <button
                          className="btn-secondary text-sm px-4 py-2"
                          onClick={() => setRefundModal(null)}
                          disabled={paymentActionLoading}
                        >
                          Hủy bỏ
                        </button>
                        <button
                          className="btn-primary text-sm px-4 py-2 bg-rose-600 hover:bg-rose-500"
                          onClick={handleRefundPayment}
                          disabled={paymentActionLoading}
                        >
                          {paymentActionLoading ? 'Đang xử lý…' : 'Xác nhận hoàn tiền'}
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Popup thu tiền thành công: dấu tick xanh vẽ bằng SVG, không dùng emoji */}
                {paymentSuccess && (
                  <div
                    className="fixed inset-0 z-[1000] flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
                    onMouseDown={(e) => {
                      if (e.target === e.currentTarget) setPaymentSuccess(null)
                    }}
                  >
                    <div
                      className="w-full max-w-sm rounded-2xl border border-slate-700 bg-slate-900 p-6 text-center shadow-2xl"
                      role="alertdialog"
                      aria-modal="true"
                      aria-labelledby="payment-success-title"
                    >
                      <svg
                        width="72"
                        height="72"
                        viewBox="0 0 72 72"
                        aria-hidden="true"
                        style={{ display: 'block', margin: '0 auto' }}
                      >
                        <circle cx="36" cy="36" r="34" fill="#dcfce7" />
                        <circle cx="36" cy="36" r="26" fill="#16a34a" />
                        <path
                          d="M24 37.5l8 8 16-17"
                          fill="none"
                          stroke="#ffffff"
                          strokeWidth="5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                      <h3
                        id="payment-success-title"
                        className="mt-4 text-lg font-bold"
                        style={{ color: '#18181b' }}
                      >
                        Thu tiền thành công
                      </h3>
                      <p className="mt-1 text-sm" style={{ color: '#52525b' }}>
                        Hóa đơn{' '}
                        <strong className="font-mono-code" style={{ color: '#18181b' }}>
                          {paymentSuccess.code}
                        </strong>{' '}
                        đã được ghi nhận. Gói tập đã được kích hoạt.
                      </p>
                      <div className="mt-4 space-y-2 rounded-xl border border-slate-800 bg-slate-950/60 p-3.5 text-left text-sm">
                        <div className="flex justify-between">
                          <span className="text-slate-400">Hội viên:</span>
                          <strong className="text-white">{paymentSuccess.memberName}</strong>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">Gói tập:</span>
                          <span className="text-white">{paymentSuccess.planName}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">Số tiền đã thu:</span>
                          <strong className="font-mono-code" style={{ color: '#16a34a' }}>
                            {money(paymentSuccess.amount)}
                          </strong>
                        </div>
                      </div>
                      <button
                        type="button"
                        autoFocus
                        className="btn-primary mt-6 w-full py-2 text-sm font-medium"
                        onClick={() => setPaymentSuccess(null)}
                      >
                        Đóng
                      </button>
                    </div>
                  </div>
                )}

                {/* Modal xác nhận thu tiền với mật khẩu nhân viên */}
                {confirmModal && (
                  <div className="fixed inset-0 z-[999] flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
                    <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl">
                      <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                        <h3 className="text-lg font-bold text-white flex items-center gap-2">
                          <span className="text-emerald-400">💵</span> Xác nhận thu tiền
                        </h3>
                        <span className="font-mono-code text-xs px-2.5 py-1 rounded bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/30">
                          {confirmModal.code}
                        </span>
                      </div>

                      <div className="mt-4 space-y-2 text-sm text-slate-300 bg-slate-950/60 p-3.5 rounded-xl border border-slate-800">
                        <div className="flex justify-between">
                          <span className="text-slate-400">Hội viên:</span>
                          <strong className="text-white">{confirmModal.memberName}</strong>
                        </div>
                        {confirmModal.memberPhone && (
                          <div className="flex justify-between">
                            <span className="text-slate-400">Số điện thoại:</span>
                            <span className="font-mono-code text-slate-200">{confirmModal.memberPhone}</span>
                          </div>
                        )}
                        <div className="flex justify-between">
                          <span className="text-slate-400">Gói tập:</span>
                          <span className="text-white font-medium">{confirmModal.planName}</span>
                        </div>
                        <div className="flex justify-between border-t border-slate-800/80 pt-2">
                          <span className="text-slate-400">Số tiền cần thu:</span>
                          <strong className="text-emerald-400 font-mono-code text-base">{money(confirmModal.amount)}</strong>
                        </div>
                        <div className="flex justify-between text-xs text-slate-400">
                          <span>Phương thức:</span>
                          <span>{confirmModal.method === 'CASH' ? 'Tiền mặt tại quầy' : confirmModal.method}</span>
                        </div>
                      </div>

                      <form onSubmit={handleConfirmPaymentSubmit} className="mt-4">
                        <label className="block text-xs font-semibold text-slate-300 mb-1.5 uppercase tracking-wider font-mono-code">
                          Mật khẩu tài khoản nhân viên <span className="text-rose-400">*</span>
                        </label>
                        <input
                          type="password"
                          autoFocus
                          autoComplete="current-password"
                          required
                          className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                          placeholder="Nhập mật khẩu tài khoản của bạn để xác thực..."
                          value={confirmPassword}
                          onChange={(e) => {
                            setConfirmPassword(e.target.value)
                            setConfirmError('')
                          }}
                        />
                        <p className="mt-1.5 text-[11px] text-slate-400">
                          🔒 Thao tác yêu cầu mật khẩu để xác thực quyền thu ngân và ghi nhận vào nhật ký hệ thống.
                        </p>

                        {confirmError && (
                          <div role="alert" className="mt-3 p-3 rounded-xl bg-rose-950/50 border border-rose-500/30 text-rose-300 text-xs font-mono-code flex items-start gap-2">
                            <span>⚠️</span>
                            <span className="flex-1 leading-relaxed">{confirmError}</span>
                          </div>
                        )}

                        <div className="mt-6 flex justify-end gap-3">
                          <button
                            type="button"
                            className="btn-secondary text-sm px-4 py-2"
                            onClick={() => {
                              setConfirmModal(null)
                              setConfirmPassword('')
                              setConfirmError('')
                            }}
                            disabled={paymentActionLoading}
                          >
                            Hủy bỏ
                          </button>
                          <button
                            type="submit"
                            className="btn-primary text-sm px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-medium"
                            disabled={paymentActionLoading || !confirmPassword.trim()}
                          >
                            {paymentActionLoading ? 'Đang xác thực…' : 'Xác nhận đã thu'}
                          </button>
                        </div>
                      </form>
                    </div>
                  </div>
                )}
              </div>
            )
          })()}

        {tab === 'feedback' && (
          <section className={panel}>
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
              <div>
                <h2 className="text-xl font-bold text-white">Hộp thư phản ánh dịch vụ</h2>
                <p className="mt-1 text-sm text-slate-400">
                  Phân loại tin nhắn phản ánh dịch vụ từ Hội viên và Huấn luyện viên (PT) đến Ban
                  Quản lý.
                </p>
              </div>
              <button
                onClick={async () => {
                  try {
                    const [mThreads, pThreads] = await Promise.all([
                      api.staffFeedbackThreads('MEMBER').catch(() => []),
                      api.staffFeedbackThreads('PT').catch(() => []),
                    ])
                    setMemberThreads(Array.isArray(mThreads) ? mThreads : [])
                    setPtThreads(Array.isArray(pThreads) ? pThreads : [])
                    if (activeThread) {
                      const msgs = await api.staffFeedbackMessages(activeThread.accountId)
                      setThreadMessages(Array.isArray(msgs) ? msgs : [])
                    }
                    notify('Đã làm mới dữ liệu phản ánh.')
                  } catch {
                    notify('Không thể làm mới danh sách.', true)
                  }
                }}
                className={secondary}
                title="Làm mới danh sách phản ánh"
              >
                ↻ Làm mới
              </button>
            </div>

            {/* 2 KHU VỰC CHUYÊN BIỆT THEO YÊU CẦU */}
            <div className="mb-4 flex flex-wrap gap-2 border-b border-slate-800 pb-3">
              <button
                onClick={() => {
                  setFeedbackRoleTab('MEMBER')
                  setActiveThread(null)
                  setThreadMessages([])
                }}
                className={`${button} flex items-center gap-2 ${
                  feedbackRoleTab === 'MEMBER'
                    ? 'bg-emerald-500 text-white font-bold shadow-md shadow-emerald-500/20'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                }`}
              >
                <span>👤 Tin nhắn phản ánh từ Hội viên</span>
                <span className="rounded-full bg-slate-900/80 px-2.5 py-0.5 text-sm font-bold text-emerald-300">
                  {memberThreads.length}
                </span>
              </button>
              <button
                onClick={() => {
                  setFeedbackRoleTab('PT')
                  setActiveThread(null)
                  setThreadMessages([])
                }}
                className={`${button} flex items-center gap-2 ${
                  feedbackRoleTab === 'PT'
                    ? 'bg-amber-500 text-white font-bold shadow-md shadow-amber-500/20'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                }`}
              >
                <span>🏋️ Tin nhắn phản ánh từ PT</span>
                <span className="rounded-full bg-slate-900/80 px-2.5 py-0.5 text-sm font-bold text-amber-300">
                  {ptThreads.length}
                </span>
              </button>
            </div>

            {/* BỐ CỤC KHUNG CHAT: CỘT TRÁI (DANH SÁCH HỘI THOẠI) - CỘT PHẢI (NỘI DUNG CHAT) */}
            <div className="grid gap-4 lg:grid-cols-12 min-h-[550px]">
              {/* CỘT TRÁI */}
              <div className="lg:col-span-4 rounded-xl border border-slate-800 bg-slate-950/80 p-3 flex flex-col">
                <div className="mb-3">
                  <input
                    className={input}
                    placeholder={`🔍 Tìm ${feedbackRoleTab === 'MEMBER' ? 'hội viên' : 'HLV'} phản ánh...`}
                    value={feedbackSearch}
                    onChange={(e) => setFeedbackSearch(e.target.value)}
                  />
                </div>
                <div className="flex-1 overflow-y-auto space-y-2 pr-1 max-h-[500px]">
                  {currentThreads.length === 0 ? (
                    <div className="py-12 text-center text-sm text-slate-500">
                      Chưa có phản ánh nào từ{' '}
                      {feedbackRoleTab === 'MEMBER' ? 'hội viên' : 'huấn luyện viên'}.
                    </div>
                  ) : (
                    currentThreads.map((thread) => {
                      const isSelected = activeThread?.accountId === thread.accountId
                      return (
                        <div
                          key={thread.accountId}
                          onClick={() => selectThread(thread)}
                          className={`p-3 rounded-xl cursor-pointer border transition text-left ${
                            isSelected
                              ? 'border-emerald-500/60 bg-emerald-500/10 shadow-sm'
                              : 'border-slate-800/80 bg-slate-900/60 hover:bg-slate-800/50 hover:border-slate-700'
                          }`}
                        >
                          <div className="flex justify-between items-start gap-1">
                            <strong className="text-sm font-semibold text-white truncate">
                              {thread.name}
                            </strong>
                            <span className="text-sm text-slate-500 whitespace-nowrap">
                              {thread.lastMessageAt ? fmtDate(thread.lastMessageAt) : ''}
                            </span>
                          </div>
                          <p className="text-sm text-slate-400 mt-0.5 truncate">{thread.email}</p>
                          <p className="text-sm text-slate-300 mt-2 line-clamp-1 italic">
                            "{thread.lastMessage || 'Chưa có nội dung'}"
                          </p>
                        </div>
                      )
                    })
                  )}
                </div>
              </div>

              {/* CỘT PHẢI: KHUNG TRÒ CHUYỆN */}
              <div className="lg:col-span-8 rounded-xl border border-slate-800 bg-slate-950/90 flex flex-col overflow-hidden min-h-[520px]">
                {activeThread ? (
                  <>
                    <div className="p-3.5 border-b border-slate-800 bg-slate-900/60 flex items-center justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <strong className="text-white text-base">{activeThread.name}</strong>
                          <span
                            className={`text-sm px-2.5 py-0.5 rounded-full font-semibold ${
                              activeThread.role === 'MEMBER'
                                ? 'border border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                                : 'border border-amber-500/30 bg-amber-500/10 text-amber-400'
                            }`}
                          >
                            {activeThread.role === 'MEMBER' ? 'Hội viên' : 'Huấn luyện viên'}
                          </span>
                        </div>
                        <p className="text-sm text-slate-400 mt-0.5">
                          Email: {activeThread.email}{' '}
                          {activeThread.phone ? `· SĐT: ${activeThread.phone}` : ''}
                        </p>
                      </div>
                      <button
                        onClick={() => selectThread(activeThread)}
                        className={secondary}
                        style={{ padding: '4px 10px', fontSize: 12 }}
                      >
                        ↻ Nạp lại
                      </button>
                    </div>

                    <div className="flex-1 overflow-y-auto p-4 space-y-3 max-h-[420px]">
                      {isLoadingMessages ? (
                        <p className="text-center text-sm text-slate-500 py-10">
                          Đang tải tin nhắn…
                        </p>
                      ) : threadMessages.length === 0 ? (
                        <p className="text-center text-sm text-slate-500 py-10">
                          Chưa có tin nhắn trong cuộc trò chuyện này.
                        </p>
                      ) : (
                        threadMessages.map((msg) => {
                          const isStaff = msg.isStaffReply || msg.staffReply
                          return (
                            <div
                              key={msg.id}
                              className={`flex flex-col max-w-[80%] ${
                                isStaff ? 'ml-auto items-end' : 'mr-auto items-start'
                              }`}
                            >
                              <span className="text-sm text-slate-400 mb-1">
                                {isStaff
                                  ? `🛡️ ${msg.senderName || 'Staff FitHub'}`
                                  : msg.senderName}{' '}
                                · {fmtDate(msg.createdAt)}
                              </span>
                              <div
                                className={`p-3 rounded-2xl text-sm leading-relaxed ${
                                  isStaff
                                    ? 'bg-emerald-500 text-white font-medium rounded-tr-sm shadow-sm'
                                    : 'bg-slate-800 text-slate-100 border border-slate-700/80 rounded-tl-sm shadow-sm'
                                }`}
                              >
                                {msg.content}
                              </div>
                            </div>
                          )
                        })
                      )}
                    </div>

                    <form
                      onSubmit={handleSendReply}
                      className="p-3 border-t border-slate-800 bg-slate-900/70 flex gap-2"
                    >
                      <input
                        className={input}
                        placeholder={`Nhập phản hồi gửi đến ${activeThread.name}...`}
                        value={replyContent}
                        onChange={(e) => setReplyContent(e.target.value)}
                        disabled={isSendingReply}
                      />
                      <button
                        type="submit"
                        disabled={isSendingReply || !replyContent.trim()}
                        className={primary}
                      >
                        {isSendingReply ? 'Đang gửi…' : 'Gửi phản hồi'}
                      </button>
                    </form>
                  </>
                ) : (
                  <div className="flex-1 grid place-items-center p-8 text-center text-slate-500">
                    <div>
                      <div className="text-4xl mb-2">💬</div>
                      <p className="text-sm font-medium text-slate-300">
                        Chọn một cuộc trò chuyện để mở khung chat
                      </p>
                      <p className="text-sm text-slate-500 mt-1 max-w-sm mx-auto">
                        Chọn một phản ánh từ danh sách{' '}
                        {feedbackRoleTab === 'MEMBER' ? 'Hội viên' : 'Huấn luyện viên'} bên trái để
                        xem nội dung và gửi phản hồi.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </section>
        )}
        {/* THÔNG BÁO TOAST - PHÂN BIỆT RÕ LỖI VÀ THÀNH CÔNG */}
        {notice && (
          <div
            role="status"
            className={`fixed right-5 top-5 z-[60] max-w-md rounded-xl border px-4 py-3 text-sm font-semibold shadow-2xl backdrop-blur-md transition-all ${
              notice.isError
                ? 'border-rose-500/60 bg-rose-950/90 text-rose-200 shadow-rose-950/50'
                : 'border-emerald-500/40 bg-slate-900/95 text-emerald-400 shadow-emerald-950/50'
            }`}
          >
            <div className="flex items-center gap-2">
              <span>{notice.isError ? '⚠️' : '✓'}</span>
              <span>{notice.text}</span>
            </div>
          </div>
        )}
      </div>
    </main>
  )
}
