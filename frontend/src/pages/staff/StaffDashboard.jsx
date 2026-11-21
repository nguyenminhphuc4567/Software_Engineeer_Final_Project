import { useMemo, useState, useEffect, useCallback } from 'react'
import { useAuth } from '../../context/AuthContext'
import { api } from '../../services/http'
import { fmtDate } from '../../utils/datetime'

const TABS = [
  ['overview', 'Tổng quan'],
  ['members', 'Hội viên'],
  ['pts', 'Huấn luyện viên'],
  ['plans', 'Membership'],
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
  }[s] || s)

function downloadCSV(rows, filename) {
  const csv =
    '\uFEFF' +
    rows.map((row) => row.map((v) => `"${String(v ?? '').replaceAll('"', '""')}"`).join(',')).join('\n')
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }))
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

const panel = 'rounded-2xl border border-slate-800 bg-slate-900/90 p-5 shadow-xl shadow-black/20 backdrop-blur-sm'
const button = 'rounded-xl px-3.5 py-2 text-sm font-semibold transition active:scale-[0.98]'
const primary = `${button} bg-emerald-500 text-slate-950 font-bold hover:bg-emerald-400 shadow-lg shadow-emerald-500/20`
const secondary = `${button} border border-slate-700 bg-slate-800/80 text-slate-200 hover:bg-slate-700 hover:text-white`
const input = 'w-full rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2 text-sm text-slate-100 placeholder-slate-500 outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition'

export default function StaffDashboard() {
  const { user, logout } = useAuth()

  // --- DỮ LIỆU ĐỒNG BỘ 100% TỪ API BACKEND (KHÔNG FALLBACK SANG MOCK DATA) ---
  const [dbMembers, setDbMembers] = useState([])
  const [dbPTs, setDbPTs] = useState([])
  const [dbPlans, setDbPlans] = useState([])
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
        api.adminPlans().catch(() => api.plans()),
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
        setDbPlans(results[3].value)
      } else {
        setDbPlans([])
      }
      if (results[4].status === 'fulfilled' && Array.isArray(results[4].value)) {
        setPermissions(results[4].value)
      }
      // Nạp luồng phản ánh từ Hội viên và PT
      try {
        const [mThreads, pThreads] = await Promise.all([
          api.staffFeedbackThreads("MEMBER").catch(() => []),
          api.staffFeedbackThreads("PT").catch(() => []),
        ])
        setMemberThreads(Array.isArray(mThreads) ? mThreads : [])
        setPtThreads(Array.isArray(pThreads) ? pThreads : [])
      } catch (err) {}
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
      if (key === 'payments') return user?.role === 'ADMIN' || staffPerms.includes('plans') || staffPerms.includes('payments')
      if (user?.role === 'ADMIN') return true
      return staffPerms.includes(key)
    })
  }, [staffPerms, user])

  const canExportReports = user?.role === 'ADMIN' || staffPerms.includes('reports') || staffPerms.includes('bookings')

  const [search, setSearch] = useState('')
  const [bookingStatus, setBookingStatus] = useState('ALL')
  // Quản lý hóa đơn & thu phí (Mức 1)
  const [payments, setPayments] = useState([])
  const [loadingPayments, setLoadingPayments] = useState(false)
  const [paymentFilter, setPaymentFilter] = useState('ALL')
  const [paymentSearch, setPaymentSearch] = useState('')
  const [refundModal, setRefundModal] = useState(null)
  const [refundReason, setRefundReason] = useState('')
  const [paymentActionLoading, setPaymentActionLoading] = useState(false)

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

  const handleConfirmPayment = async (inv) => {
    if (!window.confirm(`Xác nhận đã thu ${money(inv.amount)} cho hóa đơn ${inv.code} của hội viên ${inv.memberName}?`)) return
    setPaymentActionLoading(true)
    try {
      await api.confirmStaffPayment(inv.id)
      alert(`Đã xác nhận thu tiền thành công cho hóa đơn ${inv.code}! Gói tập đã được kích hoạt.`)
      await loadPayments()
    } catch (err) {
      alert(`Lỗi xác nhận: ${err.message || 'Không thể xác nhận'}`)
    } finally {
      setPaymentActionLoading(false)
    }
  }

  const handleRefundPayment = async () => {
    if (!refundModal) return
    setPaymentActionLoading(true)
    try {
      await api.refundStaffPayment(refundModal.id, refundReason || 'Hoàn tiền tại quầy theo yêu cầu')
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

  const [feedbackRoleTab, setFeedbackRoleTab] = useState("MEMBER")
  const [memberThreads, setMemberThreads] = useState([])
  const [ptThreads, setPtThreads] = useState([])
  const [activeThread, setActiveThread] = useState(null)
  const [threadMessages, setThreadMessages] = useState([])
  const [replyContent, setReplyContent] = useState("")
  const [isSendingReply, setIsSendingReply] = useState(false)
  const [isLoadingMessages, setIsLoadingMessages] = useState(false)
  const [feedbackSearch, setFeedbackSearch] = useState("")
  const [notice, setNotice] = useState(null) // { text: string, isError: boolean }

  const notify = (text, isError = false) => {
    setNotice({ text, isError })
    window.setTimeout(() => setNotice(null), isError ? 4500 : 2800)
  }

  const [memberModal, setMemberModal] = useState(false)
  const [memberForm, setMemberForm] = useState({ name: '', email: '', phone: '' })
  const [planModal, setPlanModal] = useState(false)
  const [planForm, setPlanForm] = useState({
    id: '',
    name: '',
    price: 0,
    durationDays: 30,
    ptSessions: 0,
    description: '',
    status: 'ACTIVE',
  })

  const handleLogout = () => {
    logout()
    window.location.assign('/login')
  }

  const activeMembersCount = dbMembers.filter((m) => m.status === 'ACTIVE').length
  const pendingPTCount = dbPTs.filter((pt) => pt.status === 'PENDING').length
  const pendingBookingsCount = dbBookings.filter((b) => b.status === 'PENDING').length

  const filteredMembers = useMemo(
    () =>
      dbMembers.filter((m) =>
        `${m.name || m.fullName || ''} ${m.email || ''} ${m.phone || ''} ${m.id || ''}`.toLowerCase().includes(search.toLowerCase()),
      ),
    [dbMembers, search],
  )

  const filteredPTs = useMemo(
    () =>
      dbPTs.filter((pt) =>
        `${pt.name || pt.fullName || ''} ${(pt.specialties || []).join(' ')}`.toLowerCase().includes(search.toLowerCase()),
      ),
    [dbPTs, search],
  )

  const filteredPlans = useMemo(
    () =>
      dbPlans.filter((p) =>
        `${p.name || ''} ${p.description || ''}`.toLowerCase().includes(search.toLowerCase()),
      ),
    [dbPlans, search],
  )

  const filteredBookings = useMemo(
    () =>
      dbBookings
        .filter((b) => {
          const matchesText = `${b.id || ''} ${b.memberName || ''} ${b.ptName || ''}`.toLowerCase().includes(search.toLowerCase())
          return matchesText && (bookingStatus === 'ALL' || b.status === bookingStatus)
        })
        .sort((a, b) => `${b.date || ''}${b.start || ''}`.localeCompare(`${a.date || ''}${a.start || ''}`)),
    [dbBookings, search, bookingStatus],
  )

  // --- CÁC THAO TÁC GHI DỮ LIỆU: BẢO LƯU LỖI SERVER, TUYỆT ĐỐI KHÔNG GHI ÂM THẦM VÀO LOCALSTORAGE ---
  const handleToggleMemberStatus = async (m) => {
    const nextStatus = m.status === 'ACTIVE' ? 'LOCKED' : 'ACTIVE'
    try {
      await api.updateStaffMemberStatus(Number(m.id), nextStatus)
      setDbMembers((prev) => prev.map((item) => (item.id === m.id ? { ...item, status: nextStatus } : item)))
      notify(nextStatus === 'LOCKED' ? 'Đã khóa hội viên trên máy chủ thành công.' : 'Đã mở khóa hội viên trên máy chủ thành công.')
    } catch (err) {
      notify('Lỗi máy chủ: ' + (err.message || 'Không thể cập nhật trạng thái hội viên.'), true)
    }
  }

  const handleEditMember = async (m) => {
    const currentName = m.name || m.fullName || ''
    const name = window.prompt('Họ tên hội viên:', currentName)
    if (name === null) return
    const phone = window.prompt('Số điện thoại:', m.phone || '')
    if (phone === null) return

    try {
      const updated = await api.updateStaffMember(Number(m.id), {
        name: name.trim(),
        phone: phone.trim(),
      })
      setDbMembers((prev) =>
        prev.map((item) => (item.id === m.id ? { ...item, name: updated.name || name.trim(), phone: updated.phone || phone.trim() } : item)),
      )
      notify('Đã cập nhật thông tin hội viên trên máy chủ thành công.')
    } catch (err) {
      notify('Lỗi cập nhật hội viên: ' + (err.message || 'Thao tác chưa được lưu trên máy chủ.'), true)
    }
  }

  const handleUpdatePtStatus = async (ptId, nextStatus) => {
    try {
      await api.updateStaffPtStatus(Number(ptId), nextStatus)
      setDbPTs((prev) => prev.map((p) => (p.id === ptId ? { ...p, status: nextStatus } : p)))
      notify('Đã cập nhật trạng thái PT trên máy chủ thành công.')
    } catch (err) {
      notify('Lỗi cập nhật PT: ' + (err.message || 'Không thể cập nhật trạng thái PT trên máy chủ.'), true)
    }
  }

  const handleTogglePlanStatus = async (p) => {
    const nextActive = p.status !== 'ACTIVE' && p.isActive !== true
    const nextStatus = nextActive ? 'ACTIVE' : 'INACTIVE'
    try {
      await api.updateAdminPlanStatus(Number(p.id), nextActive)
      setDbPlans((prev) => prev.map((item) => (item.id === p.id ? { ...item, status: nextStatus, isActive: nextActive } : item)))
      notify(nextActive ? 'Đã kích hoạt gói trên máy chủ.' : 'Đã ngừng áp dụng gói trên máy chủ.')
    } catch (err) {
      notify('Lỗi đổi trạng thái gói: ' + (err.message || 'Thao tác chưa được lưu trên máy chủ.'), true)
    }
  }

  const cancelBookingAsStaff = async (booking, reason) => {
    try {
      await api.cancelStaffBooking(Number(booking.id), reason)
      setDbBookings((prev) =>
        prev.map((b) => (b.id === booking.id ? { ...b, status: 'CANCELLED', cancelReason: reason } : b)),
      )
      notify('Đã hủy booking trên máy chủ thành công.')
    } catch (error) {
      notify('Lỗi hủy booking: ' + (error.message || 'Không thể hủy booking trên máy chủ.'), true)
    }
  }

  const submitMember = async (e) => {
    e.preventDefault()
    if (!memberForm.name.trim() || !memberForm.email.trim()) {
      return notify('Vui lòng nhập họ tên và email.', true)
    }
    try {
      const created = await api.createStaffMember({
        name: memberForm.name.trim(),
        email: memberForm.email.trim(),
        phone: memberForm.phone.trim(),
      })
      setDbMembers((prev) => [created, ...prev])
      notify('Đã thêm hội viên mới trên máy chủ thành công.')
      setMemberForm({ name: '', email: '', phone: '' })
      setMemberModal(false)
    } catch (err) {
      notify('Lỗi thêm hội viên: ' + (err.message || 'Thao tác chưa được lưu trên máy chủ.'), true)
    }
  }

  const submitPlan = async (e) => {
    e.preventDefault()
    try {
      const payload = {
        name: planForm.name,
        price: Number(planForm.price),
        durationDays: Number(planForm.durationDays),
        ptSessions: Number(planForm.ptSessions || 0),
        benefits: planForm.description ? [planForm.description] : [],
        terms: 'Quy định tiêu chuẩn FitHub',
        featured: false,
        isActive: planForm.status === 'ACTIVE',
      }
      if (planForm.id && /^\d+$/.test(String(planForm.id))) {
        const updated = await api.updateAdminPlan(Number(planForm.id), payload)
        setDbPlans((prev) => prev.map((item) => (item.id === updated.id ? updated : item)))
        notify('Đã cập nhật gói Membership trên máy chủ thành công.')
      } else {
        const created = await api.createAdminPlan(payload)
        setDbPlans((prev) => [created, ...prev])
        notify('Đã tạo mới gói Membership trên máy chủ thành công.')
      }
      setPlanModal(false)
    } catch (err) {
      notify('Lỗi lưu gói Membership: ' + (err.message || 'Thao tác chưa được lưu trên máy chủ.'), true)
    }
  }

    const selectThread = async (thread) => {
    setActiveThread(thread)
    setIsLoadingMessages(true)
    try {
      const msgs = await api.staffFeedbackMessages(thread.accountId)
      setThreadMessages(Array.isArray(msgs) ? msgs : [])
    } catch (e) {
      notify("Lỗi tải tin nhắn: " + (e.message || "Không thể tải tin nhắn."), true)
    } finally {
      setIsLoadingMessages(false)
    }
  }

  const handleSendReply = async (e) => {
    e.preventDefault()
    if (!replyContent.trim() || !activeThread || isSendingReply) return

    const text = replyContent.trim()
    setReplyContent("")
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
      notify("Đã gửi phản hồi thành công.")
    } catch (err) {
      notify("Lỗi gửi phản hồi: " + (err.message || "Thao tác chưa được gửi."), true)
    } finally {
      setIsSendingReply(false)
    }
  }

  const currentThreads = (feedbackRoleTab === "MEMBER" ? memberThreads : ptThreads).filter((t) =>
    `${t.name || ""} ${t.email || ""} ${t.phone || ""} ${t.lastMessage || ""}`.toLowerCase().includes(feedbackSearch.toLowerCase())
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
                <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-0.5 text-xs font-bold text-emerald-400">
                  STAFF WORKSPACE
                </span>
              </div>
              <p className="text-xs font-medium text-slate-400">
                {user ? `Nhân viên: ${user.fullName || user.email} (${user.email}) · Quyền server: ${staffPerms.join(', ') || 'Mặc định'}` : 'Khu vực quản lý vận hành trung tâm'}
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
          <p className="text-xs font-bold tracking-[.2em] text-emerald-400">FITHUB CENTER · STAFF SPACE</p>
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
            <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {[
                ['Tổng hội viên', dbMembers.length, 'Tài khoản máy chủ', 'emerald'],
                ['Hội viên hoạt động', activeMembersCount, 'Có thể sử dụng dịch vụ', 'emerald'],
                ['PT chờ duyệt', pendingPTCount, 'Hồ sơ cần xử lý', 'amber'],
                ['Booking chờ xử lý', pendingBookingsCount, 'Yêu cầu đặt lịch mới', 'sky'],
              ].map(([label, value, hint, tone]) => (
                <article className={panel} key={label}>
                  <p className="text-sm font-medium text-slate-400">{label}</p>
                  <strong className="mt-2 block text-3xl font-black text-white">
                    {isLoadingApi ? '…' : value}
                  </strong>
                  <span
                    className={`mt-2 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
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
                  <span className="text-xs text-slate-400">5 lịch gần nhất</span>
                </div>
                <div className="mt-4 space-y-3">
                  {isLoadingApi ? (
                    <p className="py-6 text-center text-xs text-slate-400">Đang tải lịch đặt từ máy chủ…</p>
                  ) : dbBookings.length === 0 ? (
                    <p className="py-6 text-center text-xs text-slate-400">Chưa có lịch đặt phòng / PT nào trên máy chủ.</p>
                  ) : (
                    [...dbBookings]
                      .sort((a, b) => `${b.date || ''}${b.start || ''}`.localeCompare(`${a.date || ''}${a.start || ''}`))
                      .slice(0, 5)
                      .map((b) => (
                        <div
                          className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/60 pb-3"
                          key={b.id}
                        >
                          <div>
                            <p className="text-sm font-semibold text-white">
                              {b.memberName} <span className="text-slate-400">· HLV {b.ptName}</span>
                            </p>
                            <p className="text-xs text-slate-400">
                              📅 {fmtDate(b.date)} · ⏰ {b.start}–{b.end}
                            </p>
                          </div>
                          <span
                            className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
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
                  <span className="text-xs text-slate-400">5 tài khoản gần nhất</span>
                </div>
                <div className="mt-4 space-y-3">
                  {isLoadingApi ? (
                    <p className="py-6 text-center text-xs text-slate-400">Đang tải danh sách hội viên…</p>
                  ) : dbMembers.length === 0 ? (
                    <p className="py-6 text-center text-xs text-slate-400">Chưa có hội viên nào trên máy chủ.</p>
                  ) : (
                    [...dbMembers].slice(0, 5).map((m) => (
                      <div
                        className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/60 pb-3"
                        key={m.id}
                      >
                        <div>
                          <p className="text-sm font-semibold text-white">{m.name || m.fullName}</p>
                          <p className="text-xs text-slate-400">{m.email} · {m.phone || 'Chưa có SĐT'}</p>
                        </div>
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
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
                {tab === 'members' && (
                  <button className={primary} onClick={() => setMemberModal(true)}>
                    + Thêm hội viên
                  </button>
                )}
                {tab === 'plans' && (
                  <button
                    className={primary}
                    onClick={() => {
                      setPlanForm({
                        id: '',
                        name: '',
                        price: 0,
                        durationDays: 30,
                        ptSessions: 0,
                        description: '',
                        status: 'ACTIVE',
                      })
                      setPlanModal(true)
                    }}
                  >
                    + Thêm gói
                  </button>
                )}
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
                    <tr className="border-b border-slate-800 text-xs font-semibold uppercase text-slate-400">
                      <th className="p-3">Hội viên</th>
                      <th>Email</th>
                      <th>Điện thoại</th>
                      <th>Ngày tham gia</th>
                      <th>Trạng thái</th>
                      <th>Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredMembers.map((m) => (
                      <tr className="border-b border-slate-800/60 hover:bg-slate-800/30 transition" key={m.id}>
                        <td className="p-3">
                          <strong className="text-white">{m.name || m.fullName}</strong>
                          <p className="text-xs font-mono text-slate-400">#{m.id}</p>
                        </td>
                        <td className="text-slate-300">{m.email}</td>
                        <td className="text-slate-300">{m.phone || '—'}</td>
                        <td className="text-slate-400">{m.createdAt ? fmtDate(m.createdAt) : (m.joinedAt ? fmtDate(m.joinedAt) : '—')}</td>
                        <td>
                          <span
                            className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                              m.status === 'ACTIVE'
                                ? 'border border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                                : 'border border-rose-500/30 bg-rose-500/10 text-rose-400'
                            }`}
                          >
                            {statusLabel(m.status)}
                          </span>
                        </td>
                        <td>
                          <div className="flex gap-2">
                            <button
                              className={secondary}
                              onClick={() => handleEditMember(m)}
                            >
                              Sửa
                            </button>
                            <button
                              className={secondary}
                              onClick={() => handleToggleMemberStatus(m)}
                            >
                              {m.status === 'ACTIVE' ? 'Khóa' : 'Mở khóa'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {isLoadingApi ? (
                  <p className="py-12 text-center text-sm text-slate-400">Đang tải dữ liệu hội viên từ máy chủ…</p>
                ) : dbMembers.length === 0 ? (
                  <div className="py-12 text-center">
                    <p className="text-base font-semibold text-slate-300">Chưa có dữ liệu hội viên trên máy chủ</p>
                    <p className="mt-1 text-xs text-slate-500">Hãy nhấn "+ Thêm hội viên" để tạo tài khoản mới.</p>
                  </div>
                ) : filteredMembers.length === 0 ? (
                  <p className="py-12 text-center text-sm text-slate-400">Không tìm thấy hội viên nào phù hợp với từ khóa.</p>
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
                    <article className="rounded-xl border border-slate-800 bg-slate-950/60 p-5" key={pt.id}>
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 className="text-lg font-bold text-white">{ptName}</h3>
                          <p className="text-xs text-emerald-400 font-medium">
                            {pt.experienceYears || pt.experience || 0} năm kinh nghiệm · {(pt.specialties || []).join(', ') || 'Chưa cập nhật'}
                          </p>
                          <p className="mt-2 text-sm text-slate-300 leading-relaxed">{pt.bio || 'Chưa có thông tin mô tả.'}</p>
                          <p className="mt-2 text-xs text-slate-400">
                            Email: <span className="text-slate-300">{pt.email}</span> · SĐT: <span className="text-slate-300">{pt.phone || '—'}</span>
                          </p>
                          <p className="mt-2 text-xs text-slate-400">
                            Lịch đặt: <strong className="text-white">{dbBookings.filter((b) => b.ptId === pt.id).length}</strong> · 
                            Hoàn thành: <strong className="text-white">{dbBookings.filter((b) => b.ptId === pt.id && b.status === 'COMPLETED').length}</strong>
                          </p>
                        </div>
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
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
                  <p className="col-span-2 py-12 text-center text-sm text-slate-400">Đang tải danh sách huấn luyện viên…</p>
                ) : dbPTs.length === 0 ? (
                  <div className="col-span-2 py-12 text-center">
                    <p className="text-base font-semibold text-slate-300">Chưa có dữ liệu huấn luyện viên trên máy chủ</p>
                  </div>
                ) : filteredPTs.length === 0 ? (
                  <p className="col-span-2 py-12 text-center text-sm text-slate-400">Không tìm thấy huấn luyện viên phù hợp.</p>
                ) : null}
              </div>
            )}

            {/* TAB MEMBERSHIP */}
            {tab === 'plans' && (
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {filteredPlans.map((p) => {
                  const isActive = p.status === 'ACTIVE' || p.isActive === true
                  return (
                    <article className="rounded-xl border border-slate-800 bg-slate-950/60 p-5 flex flex-col justify-between" key={p.id}>
                      <div>
                        <div className="flex justify-between items-start gap-2">
                          <h3 className="font-bold text-white text-lg">{p.name}</h3>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              isActive
                                ? 'border border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                                : 'border border-rose-500/30 bg-rose-500/10 text-rose-400'
                            }`}
                          >
                            {statusLabel(isActive ? 'ACTIVE' : 'INACTIVE')}
                          </span>
                        </div>
                        <p className="mt-2 text-2xl font-black text-emerald-400">{money(p.price)}</p>
                        <p className="text-xs text-slate-400 mt-1">
                          ⏱ {p.durationDays} ngày · 🏋️ {p.ptSessions || 0} buổi PT
                        </p>
                        <p className="my-3 text-sm text-slate-300 leading-relaxed">
                          {p.description || (Array.isArray(p.benefits) ? p.benefits.join(', ') : '') || 'Gói tập tiêu chuẩn FitHub.'}
                        </p>
                      </div>
                      <div className="flex gap-2 pt-3 border-t border-slate-800">
                        <button
                          className={secondary}
                          onClick={() => {
                            setPlanForm({
                              id: p.id,
                              name: p.name,
                              price: p.price,
                              durationDays: p.durationDays,
                              ptSessions: p.ptSessions || 0,
                              description: p.description || (Array.isArray(p.benefits) ? p.benefits.join(', ') : ''),
                              status: isActive ? 'ACTIVE' : 'INACTIVE',
                            })
                            setPlanModal(true)
                          }}
                        >
                          Chỉnh sửa
                        </button>
                        <button
                          className={secondary}
                          onClick={() => handleTogglePlanStatus(p)}
                        >
                          {isActive ? 'Ngừng áp dụng' : 'Kích hoạt'}
                        </button>
                      </div>
                    </article>
                  )
                })}
                {isLoadingApi ? (
                  <p className="col-span-full py-12 text-center text-sm text-slate-400">Đang tải gói Membership…</p>
                ) : dbPlans.length === 0 ? (
                  <div className="col-span-full py-12 text-center">
                    <p className="text-base font-semibold text-slate-300">Chưa có gói Membership nào trên máy chủ</p>
                    <p className="mt-1 text-xs text-slate-500">Hãy nhấn "+ Thêm gói" để tạo gói tập mới.</p>
                  </div>
                ) : filteredPlans.length === 0 ? (
                  <p className="col-span-full py-12 text-center text-sm text-slate-400">Không tìm thấy gói Membership phù hợp.</p>
                ) : null}
              </div>
            )}

            {/* TAB BOOKINGS */}
            {tab === 'bookings' && (
              <>
                <div className="mb-4 flex flex-wrap gap-2">
                  {['ALL', 'PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED', 'REJECTED'].map((s) => (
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
                  ))}
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[850px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-800 text-xs font-semibold uppercase text-slate-400">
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
                        <tr className="border-b border-slate-800/60 hover:bg-slate-800/30 transition" key={b.id}>
                          <td className="p-3 font-mono text-xs text-slate-400">#{b.id}</td>
                          <td className="font-semibold text-white">{b.memberName}</td>
                          <td className="text-slate-300">{b.ptName}</td>
                          <td>
                            <p className="text-white">{fmtDate(b.date)}</p>
                            <p className="text-xs text-emerald-400">{b.start}–{b.end}</p>
                          </td>
                          <td>
                            <span
                              className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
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
                              <span className="text-xs text-slate-500">Không có thao tác</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {isLoadingApi ? (
                    <p className="py-12 text-center text-sm text-slate-400">Đang tải lịch đặt phòng / PT từ máy chủ…</p>
                  ) : dbBookings.length === 0 ? (
                    <div className="py-12 text-center">
                      <p className="text-base font-semibold text-slate-300">Chưa có dữ liệu lịch đặt phòng / PT trên máy chủ</p>
                    </div>
                  ) : filteredBookings.length === 0 ? (
                    <p className="py-12 text-center text-sm text-slate-400">Không có booking nào phù hợp với bộ lọc.</p>
                  ) : null}
                </div>
              </>
            )}
          </section>
        )}

        {/* TAB PHẢN ÁNH DỊCH VỤ - PHÂN BIỆT RÕ 2 KHU VỰC: HỘI VIÊN VÀ PT */}
        {tab === "payments" && (() => {
          const visiblePayments = payments.filter((p) => {
            const matchStatus = paymentFilter === 'ALL' || p.status === paymentFilter
            const matchQuery = !paymentSearch.trim() || `${p.code} ${p.memberName} ${p.memberPhone} ${p.planName}`.toLowerCase().includes(paymentSearch.toLowerCase())
            return matchStatus && matchQuery
          })
          const pendingCount = payments.filter((p) => p.status === 'PENDING').length
          const pendingTotal = payments.filter((p) => p.status === 'PENDING').reduce((s, p) => s + Number(p.amount || 0), 0)
          const paidTotal = payments.filter((p) => p.status === 'PAID').reduce((s, p) => s + Number(p.amount || 0), 0)
          const refundedTotal = payments.filter((p) => p.status === 'REFUNDED').reduce((s, p) => s + Number(p.amount || 0), 0)

          return (
            <div className="space-y-6">
              {/* Thẻ thống kê nhanh */}
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-5">
                  <p className="text-xs font-bold tracking-wider text-amber-400">CHỜ THU TIỀN (PENDING)</p>
                  <strong className="mt-2 block text-2xl font-black text-white">{money(pendingTotal)}</strong>
                  <p className="mt-1 text-xs text-amber-300">{pendingCount} hóa đơn đang chờ lễ tân xác nhận</p>
                </div>
                <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-5">
                  <p className="text-xs font-bold tracking-wider text-emerald-400">ĐÃ THU THỰC TẾ (PAID)</p>
                  <strong className="mt-2 block text-2xl font-black text-white">{money(paidTotal)}</strong>
                  <p className="mt-1 text-xs text-emerald-300">Tổng doanh thu gói đã vào tài khoản</p>
                </div>
                <div className="rounded-2xl border border-purple-500/30 bg-purple-500/10 p-5">
                  <p className="text-xs font-bold tracking-wider text-purple-400">ĐÃ HOÀN TIỀN (REFUNDED)</p>
                  <strong className="mt-2 block text-2xl font-black text-white">{money(refundedTotal)}</strong>
                  <p className="mt-1 text-xs text-purple-300">Tổng tiền đã hoàn trả cho khách</p>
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
                <button className="btn-secondary text-xs px-3 py-2" onClick={loadPayments} disabled={loadingPayments}>
                  {loadingPayments ? 'Đang tải…' : '🔄 Làm mới'}
                </button>
              </div>

              {/* Bảng danh sách hóa đơn */}
              <div className="overflow-x-auto rounded-2xl border border-slate-700 bg-slate-900">
                <table className="w-full text-left text-sm text-slate-200">
                  <thead className="border-b border-slate-700 bg-slate-950/60 text-xs text-slate-400">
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
                      const isPending = p.status === 'PENDING';
                      const isPaid = p.status === 'PAID';
                      const isRefunded = p.status === 'REFUNDED';
                      return (
                        <tr key={p.id} className="border-b border-slate-800 hover:bg-slate-800/40">
                          <td className="p-3 font-mono text-xs font-bold text-slate-300">{p.code}</td>
                          <td>
                            <strong className="block text-white">{p.memberName}</strong>
                            <span className="text-xs text-slate-400">{p.memberPhone || '—'}</span>
                          </td>
                          <td>{p.planName}</td>
                          <td className="font-semibold text-emerald-300">{money(p.amount)}</td>
                          <td>
                            <span className="text-xs text-slate-300">
                              {p.method === 'CASH' ? 'Tiền mặt' : p.method === 'TRANSFER' ? 'Chuyển khoản' : 'Ví/Thẻ'}
                            </span>
                          </td>
                          <td className="text-xs text-slate-400">{p.createdDate || p.paidDate || '—'}</td>
                          <td>
                            <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              isPending ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' :
                              isPaid ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' :
                              isRefunded ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30' :
                              'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                            }`}>
                              {isPending ? 'Chờ thu' : isPaid ? 'Đã thu' : isRefunded ? 'Đã hoàn' : 'Thất bại'}
                            </span>
                          </td>
                          <td className="p-3 text-right">
                            {isPending && (
                              <button
                                className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500 transition"
                                onClick={() => handleConfirmPayment(p)}
                                disabled={paymentActionLoading}
                              >
                                ✓ Xác nhận đã thu
                              </button>
                            )}
                            {isPaid && (
                              <button
                                className="rounded-lg border border-rose-500/50 bg-rose-500/10 px-3 py-1.5 text-xs font-bold text-rose-300 hover:bg-rose-500/20 transition"
                                onClick={() => { setRefundModal(p); setRefundReason(''); }}
                                disabled={paymentActionLoading}
                              >
                                ↩ Hoàn tiền
                              </button>
                            )}
                            {!isPending && !isPaid && (
                              <span className="text-xs text-slate-500">—</span>
                            )}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
                {!visiblePayments.length && !loadingPayments && (
                  <p className="py-12 text-center text-sm text-slate-400">Không tìm thấy giao dịch nào phù hợp.</p>
                )}
              </div>

              {/* Modal hoàn tiền */}
              {refundModal && (
                <div className="fixed inset-0 z-[999] flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
                  <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl">
                    <h3 className="text-lg font-bold text-white">Hoàn tiền hóa đơn {refundModal.code}</h3>
                    <p className="mt-1 text-xs text-slate-400">
                      Hội viên: <strong className="text-white">{refundModal.memberName}</strong> • Số tiền: <strong className="text-rose-400">{money(refundModal.amount)}</strong>
                    </p>
                    <p className="mt-3 text-xs text-rose-300/90 leading-relaxed bg-rose-500/10 p-3 rounded-xl border border-rose-500/20">
                      ⚠️ Lưu ý: Khi hoàn tiền, gói tập <strong>{refundModal.planName}</strong> của hội viên sẽ lập tức bị hủy bỏ (CANCELLED) và ghi nhận vào lịch sử kiểm toán hệ thống.
                    </p>
                    <div className="mt-4">
                      <label className="block text-xs font-semibold text-slate-300 mb-1">Lý do hoàn tiền:</label>
                      <textarea
                        className="w-full rounded-xl border border-slate-700 bg-slate-950 p-2.5 text-sm text-white placeholder-slate-500"
                        rows="3"
                        placeholder="Nhập lý do khách yêu cầu hoàn tiền..."
                        value={refundReason}
                        onChange={(e) => setRefundReason(e.target.value)}
                      />
                    </div>
                    <div className="mt-6 flex justify-end gap-3">
                      <button className="btn-secondary text-xs px-4 py-2" onClick={() => setRefundModal(null)} disabled={paymentActionLoading}>Hủy bỏ</button>
                      <button className="btn-primary text-xs px-4 py-2 bg-rose-600 hover:bg-rose-500" onClick={handleRefundPayment} disabled={paymentActionLoading}>
                        {paymentActionLoading ? 'Đang xử lý…' : 'Xác nhận hoàn tiền'}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )
        })()}

        {tab === "feedback" && (
          <section className={panel}>
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
              <div>
                <h2 className="text-xl font-bold text-white">Hộp thư phản ánh dịch vụ</h2>
                <p className="mt-1 text-xs text-slate-400">
                  Phân loại tin nhắn phản ánh dịch vụ từ Hội viên và Huấn luyện viên (PT) đến Ban Quản lý.
                </p>
              </div>
              <button
                onClick={async () => {
                  try {
                    const [mThreads, pThreads] = await Promise.all([
                      api.staffFeedbackThreads("MEMBER").catch(() => []),
                      api.staffFeedbackThreads("PT").catch(() => []),
                    ])
                    setMemberThreads(Array.isArray(mThreads) ? mThreads : [])
                    setPtThreads(Array.isArray(pThreads) ? pThreads : [])
                    if (activeThread) {
                      const msgs = await api.staffFeedbackMessages(activeThread.accountId)
                      setThreadMessages(Array.isArray(msgs) ? msgs : [])
                    }
                    notify("Đã làm mới dữ liệu phản ánh.")
                  } catch (e) {
                    notify("Không thể làm mới danh sách.", true)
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
                  setFeedbackRoleTab("MEMBER")
                  setActiveThread(null)
                  setThreadMessages([])
                }}
                className={`${button} flex items-center gap-2 ${
                  feedbackRoleTab === "MEMBER"
                    ? "bg-emerald-500 text-white font-bold shadow-md shadow-emerald-500/20"
                    : "text-slate-400 hover:text-white hover:bg-slate-800/60"
                }`}
              >
                <span>👤 Tin nhắn phản ánh từ Hội viên</span>
                <span className="rounded-full bg-slate-900/80 px-2.5 py-0.5 text-xs font-bold text-emerald-300">
                  {memberThreads.length}
                </span>
              </button>
              <button
                onClick={() => {
                  setFeedbackRoleTab("PT")
                  setActiveThread(null)
                  setThreadMessages([])
                }}
                className={`${button} flex items-center gap-2 ${
                  feedbackRoleTab === "PT"
                    ? "bg-amber-500 text-white font-bold shadow-md shadow-amber-500/20"
                    : "text-slate-400 hover:text-white hover:bg-slate-800/60"
                }`}
              >
                <span>🏋️ Tin nhắn phản ánh từ PT</span>
                <span className="rounded-full bg-slate-900/80 px-2.5 py-0.5 text-xs font-bold text-amber-300">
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
                    placeholder={`🔍 Tìm ${feedbackRoleTab === "MEMBER" ? "hội viên" : "HLV"} phản ánh...`}
                    value={feedbackSearch}
                    onChange={(e) => setFeedbackSearch(e.target.value)}
                  />
                </div>
                <div className="flex-1 overflow-y-auto space-y-2 pr-1 max-h-[500px]">
                  {currentThreads.length === 0 ? (
                    <div className="py-12 text-center text-xs text-slate-500">
                      Chưa có phản ánh nào từ {feedbackRoleTab === "MEMBER" ? "hội viên" : "huấn luyện viên"}.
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
                              ? "border-emerald-500/60 bg-emerald-500/10 shadow-sm"
                              : "border-slate-800/80 bg-slate-900/60 hover:bg-slate-800/50 hover:border-slate-700"
                          }`}
                        >
                          <div className="flex justify-between items-start gap-1">
                            <strong className="text-sm font-semibold text-white truncate">{thread.name}</strong>
                            <span className="text-[10px] text-slate-500 whitespace-nowrap">
                              {thread.lastMessageAt ? fmtDate(thread.lastMessageAt) : ""}
                            </span>
                          </div>
                          <p className="text-xs text-slate-400 mt-0.5 truncate">{thread.email}</p>
                          <p className="text-xs text-slate-300 mt-2 line-clamp-1 italic">
                            "{thread.lastMessage || "Chưa có nội dung"}"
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
                          <span className={`text-xs px-2.5 py-0.5 rounded-full font-semibold ${
                            activeThread.role === "MEMBER"
                              ? "border border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                              : "border border-amber-500/30 bg-amber-500/10 text-amber-400"
                          }`}>
                            {activeThread.role === "MEMBER" ? "Hội viên" : "Huấn luyện viên"}
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 mt-0.5">
                          Email: {activeThread.email} {activeThread.phone ? `· SĐT: ${activeThread.phone}` : ""}
                        </p>
                      </div>
                      <button
                        onClick={() => selectThread(activeThread)}
                        className={secondary}
                        style={{ padding: "4px 10px", fontSize: 12 }}
                      >
                        ↻ Nạp lại
                      </button>
                    </div>

                    <div className="flex-1 overflow-y-auto p-4 space-y-3 max-h-[420px]">
                      {isLoadingMessages ? (
                        <p className="text-center text-xs text-slate-500 py-10">Đang tải tin nhắn…</p>
                      ) : threadMessages.length === 0 ? (
                        <p className="text-center text-xs text-slate-500 py-10">Chưa có tin nhắn trong cuộc trò chuyện này.</p>
                      ) : (
                        threadMessages.map((msg) => {
                          const isStaff = msg.isStaffReply || msg.staffReply
                          return (
                            <div
                              key={msg.id}
                              className={`flex flex-col max-w-[80%] ${
                                isStaff ? "ml-auto items-end" : "mr-auto items-start"
                              }`}
                            >
                              <span className="text-[11px] text-slate-400 mb-1">
                                {isStaff ? `🛡️ ${msg.senderName || "Staff FitHub"}` : msg.senderName} · {fmtDate(msg.createdAt)}
                              </span>
                              <div
                                className={`p-3 rounded-2xl text-sm leading-relaxed ${
                                  isStaff
                                    ? "bg-emerald-500 text-white font-medium rounded-tr-sm shadow-sm"
                                    : "bg-slate-800 text-slate-100 border border-slate-700/80 rounded-tl-sm shadow-sm"
                                }`}
                              >
                                {msg.content}
                              </div>
                            </div>
                          )
                        })
                      )}
                    </div>

                    <form onSubmit={handleSendReply} className="p-3 border-t border-slate-800 bg-slate-900/70 flex gap-2">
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
                        {isSendingReply ? "Đang gửi…" : "Gửi phản hồi"}
                      </button>
                    </form>
                  </>
                ) : (
                  <div className="flex-1 grid place-items-center p-8 text-center text-slate-500">
                    <div>
                      <div className="text-4xl mb-2">💬</div>
                      <p className="text-sm font-medium text-slate-300">Chọn một cuộc trò chuyện để mở khung chat</p>
                      <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                        Chọn một phản ánh từ danh sách {feedbackRoleTab === "MEMBER" ? "Hội viên" : "Huấn luyện viên"} bên trái để xem nội dung và gửi phản hồi.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </section>
        )}

        {/* MODAL THÊM HỘI VIÊN */}
        {memberModal && (
          <div className="fixed inset-0 z-50 grid place-items-center bg-black/75 backdrop-blur-sm p-4">
            <form onSubmit={submitMember} className="w-full max-w-md space-y-4 rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl">
              <h2 className="text-xl font-bold text-white">Thêm hội viên mới</h2>
              <input
                className={input}
                placeholder="Họ và tên *"
                required
                value={memberForm.name}
                onChange={(e) => setMemberForm({ ...memberForm, name: e.target.value })}
              />
              <input
                className={input}
                type="email"
                placeholder="Email *"
                required
                value={memberForm.email}
                onChange={(e) => setMemberForm({ ...memberForm, email: e.target.value })}
              />
              <input
                className={input}
                placeholder="Số điện thoại"
                value={memberForm.phone}
                onChange={(e) => setMemberForm({ ...memberForm, phone: e.target.value })}
              />
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" className={secondary} onClick={() => setMemberModal(false)}>
                  Đóng
                </button>
                <button className={primary}>Lưu hội viên</button>
              </div>
            </form>
          </div>
        )}

        {/* MODAL GÓI MEMBERSHIP */}
        {planModal && (
          <div className="fixed inset-0 z-50 grid place-items-center bg-black/75 backdrop-blur-sm p-4">
            <form onSubmit={submitPlan} className="w-full max-w-lg space-y-4 rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl">
              <h2 className="text-xl font-bold text-white">
                {planForm.id ? 'Chỉnh sửa gói Membership' : 'Thêm gói Membership mới'}
              </h2>
              <input
                className={input}
                required
                placeholder="Tên gói *"
                value={planForm.name}
                onChange={(e) => setPlanForm({ ...planForm, name: e.target.value })}
              />
              <div className="grid grid-cols-2 gap-3">
                <label className="text-xs font-semibold text-slate-300">
                  Giá (VNĐ)
                  <input
                    className={`${input} mt-1`}
                    type="number"
                    min="0"
                    value={planForm.price}
                    onChange={(e) => setPlanForm({ ...planForm, price: e.target.value })}
                  />
                </label>
                <label className="text-xs font-semibold text-slate-300">
                  Thời hạn (ngày)
                  <input
                    className={`${input} mt-1`}
                    type="number"
                    min="1"
                    value={planForm.durationDays}
                    onChange={(e) => setPlanForm({ ...planForm, durationDays: e.target.value })}
                  />
                </label>
              </div>
              <label className="block text-xs font-semibold text-slate-300">
                Số buổi PT
                <input
                  className={`${input} mt-1`}
                  type="number"
                  min="0"
                  value={planForm.ptSessions}
                  onChange={(e) => setPlanForm({ ...planForm, ptSessions: e.target.value })}
                />
              </label>
              <textarea
                className={input}
                rows="3"
                placeholder="Mô tả / quyền lợi gói..."
                value={planForm.description || ''}
                onChange={(e) => setPlanForm({ ...planForm, description: e.target.value })}
              />
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" className={secondary} onClick={() => setPlanModal(false)}>
                  Đóng
                </button>
                <button className={primary}>Lưu gói</button>
              </div>
            </form>
          </div>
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
