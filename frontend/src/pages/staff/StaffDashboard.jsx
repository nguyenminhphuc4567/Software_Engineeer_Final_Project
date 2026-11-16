import { useMemo, useState, useEffect } from 'react'
import { mockPTs } from '../../data/mockPTs'
import { useAppData } from '../../context/AppDataContext'
import { api } from '../../services/http'
import { fmtDate } from '../../utils/datetime'

const TABS = [
  ['overview', 'Tổng quan'],
  ['members', 'Hội viên'],
  ['customers', 'Khách hàng & chi tiêu'],
  ['pts', 'Huấn luyện viên'],
  ['plans', 'Membership'],
  ['bookings', 'Booking'],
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
    '﻿' +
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
  const {
    members,
    bookings,
    plans,
    staffAccounts,
    updateMember,
    addMember,
    updatePT,
    getPTStatus,
    getPTProfile,
    savePlan,
    updatePlanStatus,
    staffUpdateBooking,
    purchases,
    memberMemberships,
    loyaltyThresholds,
    updateLoyaltyThresholds,
  } = useAppData()

  // --- DỮ LIỆU ĐỒNG BỘ TRỰC TIẾP TỪ API BACKEND ---
  const [dbMembers, setDbMembers] = useState([])
  const [dbPTs, setDbPTs] = useState([])
  const [dbPlans, setDbPlans] = useState([])
  const [dbBookings, setDbBookings] = useState([])
  const [isLoadingApi, setIsLoadingApi] = useState(false)

  const reloadData = async () => {
    setIsLoadingApi(true)
    try {
      const results = await Promise.allSettled([
        api.staffMembers(),
        api.staffPts(),
        api.staffBookings(),
        api.adminPlans().catch(() => api.plans()),
      ])
      if (results[0].status === 'fulfilled' && Array.isArray(results[0].value)) {
        setDbMembers(results[0].value)
      }
      if (results[1].status === 'fulfilled' && Array.isArray(results[1].value)) {
        setDbPTs(results[1].value)
      }
      if (results[2].status === 'fulfilled' && Array.isArray(results[2].value)) {
        setDbBookings(results[2].value)
      }
      if (results[3].status === 'fulfilled' && Array.isArray(results[3].value)) {
        setDbPlans(results[3].value)
      }
    } catch (e) {
      console.error('Lỗi khi nạp dữ liệu Staff Dashboard từ API:', e)
    } finally {
      setIsLoadingApi(false)
    }
  }

  useEffect(() => {
    reloadData()
  }, [])

  const activeMembersList = dbMembers.length > 0 ? dbMembers : members
  const activePTsList = dbPTs.length > 0 ? dbPTs : mockPTs
  const activePlansList = dbPlans.length > 0 ? dbPlans : plans
  const activeBookingsList = dbBookings.length > 0 ? dbBookings : bookings

  const [tab, setTab] = useState('overview')
  const currentStaff = staffAccounts.find((x) => x.id === localStorage.getItem('staffId'))
  const allowedTabs = TABS.filter(
    ([key]) =>
      key === 'overview' ||
      (key === 'customers'
        ? (currentStaff?.permissions || []).includes('members')
        : (currentStaff?.permissions || []).includes(key)),
  )
  const canExportReports = (currentStaff?.permissions || []).includes('reports')
  const [search, setSearch] = useState('')
  const [bookingStatus, setBookingStatus] = useState('ALL')
  const [spendFilter, setSpendFilter] = useState('ALL')
  const [tierForm, setTierForm] = useState(loyaltyThresholds)
  const [notice, setNotice] = useState('')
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
    localStorage.removeItem('token')
    localStorage.removeItem('role')
    localStorage.removeItem('staffId')
    window.location.assign('/login')
  }

  const activeMembers = activeMembersList.filter((m) => m.status === 'ACTIVE').length
  const pendingPT = activePTsList.filter((pt) => (pt.status || getPTStatus(pt.id)) === 'PENDING').length
  const pendingBookings = activeBookingsList.filter((b) => b.status === 'PENDING').length

  const filteredMembers = useMemo(
    () =>
      activeMembersList.filter((m) =>
        `${m.name} ${m.email} ${m.phone} ${m.id}`.toLowerCase().includes(search.toLowerCase()),
      ),
    [activeMembersList, search],
  )

  const spendByMember = useMemo(
    () =>
      members
        .map((m) => {
          const history = purchases.filter((p) => p.memberId === m.id)
          const total = history
            .filter((p) => p.status === 'PAID')
            .reduce((sum, p) => sum + Number(p.amount || 0), 0)
          const membershipInfo = memberMemberships[m.id]
          const daysLeft = membershipInfo?.endDate
            ? Math.max(
                0,
                Math.ceil((new Date(`${membershipInfo.endDate}T23:59:59`) - new Date()) / 86400000),
              )
            : 0
          const thresholds = loyaltyThresholds || { silver: 5000000, gold: 15000000, platinum: 30000000 }
          const tier =
            total >= thresholds.platinum
              ? 'Platinum'
              : total >= thresholds.gold
                ? 'Gold'
                : total >= thresholds.silver
                  ? 'Silver'
                  : 'Bronze'
          return { ...m, history, total, membershipInfo, daysLeft, tier }
        })
        .filter((m) =>
          `${m.name} ${m.email} ${m.phone} ${m.id}`.toLowerCase().includes(search.toLowerCase()),
        )
        .filter(
          (m) =>
            spendFilter === 'ALL' ||
            (spendFilter === 'UNDER_5M' ? m.total < 5000000 : m.tier === spendFilter),
        ),
    [members, purchases, memberMemberships, loyaltyThresholds, search, spendFilter],
  )

  const filteredPTs = activePTsList.filter((pt) =>
    `${pt.name} ${(pt.specialties || []).join(' ')}`.toLowerCase().includes(search.toLowerCase()),
  )
  const filteredPlans = activePlansList.filter((p) =>
    `${p.name} ${p.description || ''}`.toLowerCase().includes(search.toLowerCase()),
  )
  const filteredBookings = activeBookingsList
    .filter((b) => {
      const matchesText = `${b.id} ${b.memberName} ${b.ptName}`.toLowerCase().includes(search.toLowerCase())
      return matchesText && (bookingStatus === 'ALL' || b.status === bookingStatus)
    })
    .sort((a, b) => `${b.date}${b.start}`.localeCompare(`${a.date}${a.start}`))

  const notify = (message) => {
    setNotice(message)
    window.setTimeout(() => setNotice(''), 2800)
  }
  const run = (result, success) => notify(result?.ok ? success : result?.message || 'Thao tác không thành công.')

  const handleToggleMemberStatus = async (m) => {
    const nextStatus = m.status === 'ACTIVE' ? 'LOCKED' : 'ACTIVE'
    try {
      if (/^\d+$/.test(String(m.id))) {
        await api.updateStaffMemberStatus(Number(m.id), nextStatus)
      }
      setDbMembers((prev) => prev.map((item) => (item.id === m.id ? { ...item, status: nextStatus } : item)))
      updateMember(m.id, { status: nextStatus })
      notify(nextStatus === 'LOCKED' ? 'Đã khóa hội viên trên máy chủ.' : 'Đã mở khóa hội viên trên máy chủ.')
    } catch (err) {
      notify(err.message || 'Không thể cập nhật trạng thái hội viên.')
    }
  }

  const handleUpdatePtStatus = async (ptId, nextStatus) => {
    try {
      if (/^\d+$/.test(String(ptId))) {
        await api.updateStaffPtStatus(Number(ptId), nextStatus)
      }
      setDbPTs((prev) => prev.map((p) => (p.id === ptId ? { ...p, status: nextStatus } : p)))
      updatePT(ptId, { status: nextStatus })
      notify('Đã cập nhật trạng thái PT trên máy chủ.')
    } catch (err) {
      notify(err.message || 'Không thể cập nhật trạng thái PT.')
    }
  }

  const handleTogglePlanStatus = async (p) => {
    const nextActive = p.status !== 'ACTIVE' && p.isActive !== true
    const nextStatus = nextActive ? 'ACTIVE' : 'INACTIVE'
    try {
      if (/^\d+$/.test(String(p.id))) {
        await api.updateAdminPlanStatus(Number(p.id), nextActive)
      }
      setDbPlans((prev) => prev.map((item) => (item.id === p.id ? { ...item, status: nextStatus, isActive: nextActive } : item)))
      updatePlanStatus(p.id, nextStatus)
      notify(nextActive ? 'Đã kích hoạt gói trên máy chủ.' : 'Đã ngừng áp dụng gói trên máy chủ.')
    } catch (err) {
      updatePlanStatus(p.id, nextStatus)
      notify('Cập nhật gói cục bộ (API: ' + err.message + ')')
    }
  }

  const cancelBookingAsStaff = async (booking, reason) => {
    try {
      if (/^\d+$/.test(String(booking.id))) {
        await api.cancelStaffBooking(Number(booking.id), reason)
      }
      setDbBookings((prev) =>
        prev.map((b) => (b.id === booking.id ? { ...b, status: 'CANCELLED', cancelReason: reason } : b)),
      )
      staffUpdateBooking(booking.id, { status: 'CANCELLED', staffNote: reason })
      notify('Đã hủy booking thành công.')
    } catch (error) {
      notify(error.message || 'Không thể hủy booking trên máy chủ.')
    }
  }

  const submitMember = async (e) => {
    e.preventDefault()
    if (!memberForm.name.trim() || !memberForm.email.trim()) return notify('Vui lòng nhập họ tên và email.')
    try {
      const created = await api.createStaffMember({
        name: memberForm.name.trim(),
        email: memberForm.email.trim(),
        phone: memberForm.phone.trim(),
      })
      setDbMembers((prev) => [created, ...prev])
      addMember(created)
      notify('Đã thêm hội viên trên máy chủ thành công.')
      setMemberForm({ name: '', email: '', phone: '' })
      setMemberModal(false)
    } catch (err) {
      notify(err.message || 'Không thể thêm hội viên trên máy chủ.')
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
      } else {
        const created = await api.createAdminPlan(payload)
        setDbPlans((prev) => [created, ...prev])
      }
      run(savePlan(planForm), 'Đã lưu gói Membership trên máy chủ.')
    } catch (err) {
      run(savePlan(planForm), 'Đã lưu gói cục bộ (API: ' + err.message + ')')
    }
    setPlanModal(false)
  }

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

  const exportCustomers = () =>
    downloadCSV(
      [
        [
          'Mã hội viên',
          'Họ tên',
          'Email',
          'Điện thoại',
          'Tổng chi tiêu đã thanh toán',
          'Hạng',
          'Gói hiện tại',
          'Ngày hết hạn',
          'Số ngày còn lại',
          'Số giao dịch',
        ],
        ...spendByMember.map((m) => [
          m.id,
          m.name,
          m.email,
          m.phone,
          m.total,
          m.tier,
          m.membershipInfo?.planName || '',
          m.membershipInfo?.endDate || '',
          m.daysLeft,
          m.history.length,
        ]),
      ],
      'fithub-customer-spending.csv',
    )

  return (
    <main className="min-h-screen bg-[var(--slate-950)] px-4 py-8 text-slate-100 md:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        {/* Header với thương hiệu FitHub và Đăng xuất */}
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800/80 pb-6">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-500 text-lg font-black text-slate-950 shadow-md shadow-emerald-500/20">
              F
            </span>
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
                {currentStaff ? `Nhân viên: ${currentStaff.name} (${currentStaff.email})` : 'Khu vực quản lý vận hành trung tâm'}
              </p>
            </div>
          </div>
          <button onClick={handleLogout} className={secondary} title="Đăng xuất khỏi hệ thống">
            Đăng xuất
          </button>
        </header>

        {/* Tiêu đề phân hệ */}
        <div>
          <p className="text-xs font-bold tracking-[.2em] text-emerald-400">FITHUB CENTER · STAFF SPACE</p>
          <h1 className="mt-1 text-3xl font-black tracking-tight text-white">Quản lý vận hành</h1>
          <p className="mt-1 text-sm text-slate-400">
            Quản lý hội viên, huấn luyện viên, Membership và lịch đặt PT theo nghiệp vụ FitHub.
          </p>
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
                ['Tổng hội viên', members.length, 'Tất cả tài khoản hội viên', 'emerald'],
                ['Hội viên hoạt động', activeMembers, 'Có thể sử dụng dịch vụ', 'emerald'],
                ['PT chờ duyệt', pendingPT, 'Hồ sơ cần xử lý', 'amber'],
                ['Booking chờ xử lý', pendingBookings, 'Yêu cầu đặt lịch mới', 'sky'],
              ].map(([label, value, hint, tone]) => (
                <article className={panel} key={label}>
                  <p className="text-sm font-medium text-slate-400">{label}</p>
                  <strong className="mt-2 block text-3xl font-black text-white">{value}</strong>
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
                  {[...bookings]
                    .sort((a, b) => `${b.date}${b.start}`.localeCompare(`${a.date}${a.start}`))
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
                                : b.status === 'COMPLETED'
                                  ? 'border border-sky-500/30 bg-sky-500/10 text-sky-400'
                                  : 'border border-rose-500/30 bg-rose-500/10 text-rose-400'
                          }`}
                        >
                          {statusLabel(b.status)}
                        </span>
                      </div>
                    ))}
                </div>
                <button className={`${secondary} mt-4 w-full`} onClick={() => setTab('bookings')}>
                  Mở quản lý Booking →
                </button>
              </article>

              <article className={panel}>
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <h2 className="font-bold text-white text-lg">Tác vụ cần chú ý</h2>
                  <span className="text-xs text-slate-400">Cần nhân viên xử lý</span>
                </div>
                <div className="mt-4 space-y-3 text-sm">
                  <button
                    className="flex w-full items-center justify-between rounded-xl border border-amber-500/20 bg-amber-500/10 p-3.5 text-left text-amber-300 transition hover:bg-amber-500/20"
                    onClick={() => setTab('pts')}
                  >
                    <span>Hồ sơ HLV (PT) chờ duyệt</span>
                    <strong className="text-base">{pendingPT} →</strong>
                  </button>
                  <button
                    className="flex w-full items-center justify-between rounded-xl border border-sky-500/20 bg-sky-500/10 p-3.5 text-left text-sky-300 transition hover:bg-sky-500/20"
                    onClick={() => setTab('bookings')}
                  >
                    <span>Yêu cầu Booking chờ xử lý</span>
                    <strong className="text-base">{pendingBookings} →</strong>
                  </button>
                  <button
                    className="flex w-full items-center justify-between rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3.5 text-left text-emerald-300 transition hover:bg-emerald-500/20"
                    onClick={() => setTab('members')}
                  >
                    <span>Tổng danh sách hội viên</span>
                    <strong className="text-base">{members.length} →</strong>
                  </button>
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
                <h2 className="text-xl font-bold text-white">
                  {TABS.find(([key]) => key === tab)?.[1]}
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  Dữ liệu được chia sẻ đồng bộ qua AppDataContext và lưu trong localStorage.
                </p>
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
                {tab === 'customers' && canExportReports && (
                  <button className={secondary} onClick={exportCustomers}>
                    ↓ Xuất chi tiêu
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
                          <strong className="text-white">{m.name}</strong>
                          <p className="text-xs font-mono text-slate-400">{m.id}</p>
                        </td>
                        <td className="text-slate-300">{m.email}</td>
                        <td className="text-slate-300">{m.phone || '—'}</td>
                        <td className="text-slate-400">{m.joinedAt ? fmtDate(m.joinedAt) : '—'}</td>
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
                              onClick={() => {
                                const name = window.prompt('Họ tên hội viên:', m.name)
                                if (name === null) return
                                const email = window.prompt('Email:', m.email)
                                if (email === null) return
                                const phone = window.prompt('Số điện thoại:', m.phone || '')
                                if (phone === null) return
                                run(
                                  updateMember(m.id, {
                                    name: name.trim(),
                                    email: email.trim(),
                                    phone: phone.trim(),
                                  }),
                                  'Đã cập nhật hội viên.',
                                )
                              }}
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
                {!filteredMembers.length && (
                  <p className="py-12 text-center text-sm text-slate-400">Không tìm thấy hội viên nào.</p>
                )}
              </div>
            )}

            {/* TAB KHÁCH HÀNG & CHI TIÊU */}
            {tab === 'customers' && (
              <div className="space-y-5">
                <div className="grid gap-3 sm:grid-cols-3">
                  <article className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4">
                    <p className="text-xs font-semibold text-emerald-400">TỔNG CHI TIÊU ĐÃ THU</p>
                    <strong className="mt-2 block text-2xl font-black text-emerald-300">
                      {money(
                        purchases
                          .filter((p) => p.status === 'PAID')
                          .reduce((sum, p) => sum + Number(p.amount || 0), 0),
                      )}
                    </strong>
                  </article>
                  <article className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
                    <p className="text-xs font-semibold text-slate-400">KHÁCH HÀNG CÓ GIAO DỊCH</p>
                    <strong className="mt-2 block text-2xl font-black text-white">
                      {spendByMember.filter((m) => m.total > 0).length}
                    </strong>
                  </article>
                  <article className="rounded-xl border border-amber-500/20 bg-amber-500/10 p-4">
                    <p className="text-xs font-semibold text-amber-400">KHÁCH HÀNG GOLD / PLATINUM</p>
                    <strong className="mt-2 block text-2xl font-black text-amber-300">
                      {spendByMember.filter((m) => ['Gold', 'Platinum'].includes(m.tier)).length}
                    </strong>
                  </article>
                </div>

                <div className="flex flex-wrap items-end gap-3 rounded-xl border border-slate-800 bg-slate-950/40 p-4">
                  <label className="grid gap-1 text-xs font-semibold text-slate-400">
                    Lọc theo mức chi tiêu
                    <select
                      className={input}
                      value={spendFilter}
                      onChange={(e) => setSpendFilter(e.target.value)}
                    >
                      <option value="ALL">Tất cả khách hàng</option>
                      <option value="UNDER_5M">Dưới 5 triệu</option>
                      <option value="Silver">Silver</option>
                      <option value="Gold">Gold</option>
                      <option value="Platinum">Platinum</option>
                    </select>
                  </label>
                  <div className="text-xs text-slate-400">
                    Chỉ tính giao dịch đã thanh toán; giao dịch chờ hoặc đã hoàn tiền không được cộng vào tổng chi tiêu.
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full min-w-[1050px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-800 text-xs font-semibold uppercase text-slate-400">
                        <th className="p-3">Khách hàng</th>
                        <th>Liên hệ</th>
                        <th>Tổng chi tiêu</th>
                        <th>Hạng</th>
                        <th>Membership hiện tại</th>
                        <th>Hết hạn</th>
                        <th>Còn lại</th>
                        <th>Giao dịch</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[...spendByMember]
                        .sort((a, b) => b.total - a.total)
                        .map((m) => (
                          <tr key={m.id} className="border-b border-slate-800/60 align-top hover:bg-slate-800/30 transition">
                            <td className="p-3">
                              <strong className="text-white">{m.name}</strong>
                              <p className="text-xs font-mono text-slate-400">{m.id}</p>
                            </td>
                            <td>
                              <span className="text-slate-300">{m.email}</span>
                              <p className="text-xs text-slate-400">{m.phone || '—'}</p>
                            </td>
                            <td className="font-bold text-emerald-400">{money(m.total)}</td>
                            <td>
                              <span
                                className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                                  m.tier === 'Platinum'
                                    ? 'border border-purple-500/30 bg-purple-500/10 text-purple-400'
                                    : m.tier === 'Gold'
                                      ? 'border border-amber-500/30 bg-amber-500/10 text-amber-400'
                                      : m.tier === 'Silver'
                                        ? 'border border-slate-600 bg-slate-800 text-slate-300'
                                        : 'border border-orange-500/30 bg-orange-500/10 text-orange-400'
                                }`}
                              >
                                {m.tier}
                              </span>
                            </td>
                            <td>
                              <span className="text-white font-medium">{m.membershipInfo?.planName || 'Chưa có gói'}</span>
                              <p className="text-xs text-slate-400">
                                {m.membershipInfo?.status === 'ACTIVE'
                                  ? 'Đang hoạt động'
                                  : m.membershipInfo?.status || 'Chưa ghi nhận'}
                              </p>
                            </td>
                            <td className="text-slate-400">{m.membershipInfo?.endDate ? fmtDate(m.membershipInfo.endDate) : '—'}</td>
                            <td className="text-slate-300 font-semibold">{m.membershipInfo?.endDate ? `${m.daysLeft} ngày` : '—'}</td>
                            <td>
                              <details className="max-w-64">
                                <summary className="cursor-pointer font-semibold text-emerald-400 hover:text-emerald-300">
                                  Xem {m.history.length} giao dịch
                                </summary>
                                <div className="mt-2 space-y-2 rounded-lg border border-slate-800 bg-slate-950 p-2.5">
                                  {m.history.map((p) => (
                                    <div key={p.id} className="border-b border-slate-800/80 pb-2 text-xs">
                                      <strong className="text-white">{p.itemName}</strong>
                                      <p className="text-slate-300">
                                        {fmtDate(p.paidAt)} · <span className="text-emerald-400">{money(p.amount)}</span>
                                      </p>
                                      <p className="text-slate-500">
                                        {statusLabel(p.status)} · {p.method}
                                      </p>
                                    </div>
                                  ))}
                                  {!m.history.length && <p className="text-xs text-slate-500">Chưa có giao dịch.</p>}
                                </div>
                              </details>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                  {!spendByMember.length && (
                    <p className="py-12 text-center text-sm text-slate-400">Không tìm thấy khách hàng phù hợp.</p>
                  )}
                </div>

                <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
                  <h3 className="font-bold text-white">Thiết lập ngưỡng khách hàng thân thiết</h3>
                  <p className="mt-1 text-xs text-slate-400">
                    Ngưỡng áp dụng cho tổng chi tiêu đã thanh toán tích lũy.
                  </p>
                  <div className="mt-3 grid gap-3 sm:grid-cols-3">
                    {['silver', 'gold', 'platinum'].map((key) => (
                      <label key={key} className="grid gap-1 text-xs font-semibold capitalize text-slate-300">
                        {key} (VNĐ)
                        <input
                          className={input}
                          type="number"
                          min="0"
                          value={tierForm[key] ?? loyaltyThresholds[key]}
                          onChange={(e) => setTierForm({ ...tierForm, [key]: e.target.value })}
                        />
                      </label>
                    ))}
                  </div>
                  <button
                    className={`${primary} mt-3`}
                    onClick={() => {
                      const result = updateLoyaltyThresholds(tierForm)
                      run(result, 'Đã cập nhật ngưỡng xếp hạng.')
                    }}
                  >
                    Lưu ngưỡng xếp hạng
                  </button>
                </div>
              </div>
            )}

            {/* TAB HUẤN LUYỆN VIÊN */}
            {tab === 'pts' && (
              <div className="grid gap-4 md:grid-cols-2">
                {filteredPTs.map((pt) => {
                  const status = getPTStatus(pt.id)
                  const profile = getPTProfile(pt.id)
                  const info = { ...pt, ...profile }
                  return (
                    <article className="rounded-xl border border-slate-800 bg-slate-950/60 p-5" key={pt.id}>
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 className="text-lg font-bold text-white">{info.name}</h3>
                          <p className="text-xs text-emerald-400 font-medium">
                            {info.experience} năm kinh nghiệm · {(info.specialties || []).join(', ')}
                          </p>
                          <p className="mt-2 text-sm text-slate-300 leading-relaxed">{info.bio}</p>
                          <p className="mt-2 text-xs text-slate-400">
                            Ghi chú nội bộ: <span className="text-slate-300">{profile.staffNote || 'Chưa có'}</span>
                          </p>
                          <p className="mt-2 text-xs text-slate-400">
                            Booking: <strong className="text-white">{bookings.filter((b) => b.ptId === pt.id).length}</strong> · 
                            Buổi hoàn thành: <strong className="text-white">{bookings.filter((b) => b.ptId === pt.id && b.status === 'COMPLETED').length}</strong> · 
                            Hội viên đã đặt: <strong className="text-white">{new Set(bookings.filter((b) => b.ptId === pt.id).map((b) => b.memberId)).size}</strong>
                          </p>
                        </div>
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                            status === 'APPROVED'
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
                        <button
                          className={secondary}
                          onClick={() => {
                            const specialties = window.prompt(
                              'Chuyên môn (ngăn cách bằng dấu phẩy):',
                              (info.specialties || []).join(', '),
                            )
                            if (specialties === null) return
                            const bio = window.prompt('Mô tả hồ sơ PT:', info.bio || '')
                            if (bio === null) return
                            const staffNote = window.prompt('Ghi chú nội bộ:', profile.staffNote || '')
                            if (staffNote === null) return
                            run(
                              updatePT(pt.id, {
                                specialties: specialties
                                  .split(',')
                                  .map((x) => x.trim())
                                  .filter(Boolean),
                                bio,
                                staffNote,
                              }),
                              'Đã cập nhật hồ sơ PT.',
                            )
                          }}
                        >
                          Sửa hồ sơ PT
                        </button>
                      </div>
                    </article>
                  )
                })}
              </div>
            )}

            {/* TAB MEMBERSHIP */}
            {tab === 'plans' && (
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {filteredPlans.map((p) => (
                  <article className="rounded-xl border border-slate-800 bg-slate-950/60 p-5 flex flex-col justify-between" key={p.id}>
                    <div>
                      <div className="flex justify-between items-start gap-2">
                        <h3 className="font-bold text-white text-lg">{p.name}</h3>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            p.status === 'ACTIVE'
                              ? 'border border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                              : 'border border-rose-500/30 bg-rose-500/10 text-rose-400'
                          }`}
                        >
                          {statusLabel(p.status)}
                        </span>
                      </div>
                      <p className="mt-2 text-2xl font-black text-emerald-400">{money(p.price)}</p>
                      <p className="text-xs text-slate-400 mt-1">
                        ⏱ {p.durationDays} ngày · 🏋️ {p.ptSessions} buổi PT
                      </p>
                      <p className="my-3 text-sm text-slate-300 leading-relaxed">{p.description}</p>
                    </div>
                    <div className="flex gap-2 pt-3 border-t border-slate-800">
                      <button
                        className={secondary}
                        onClick={() => {
                          setPlanForm(p)
                          setPlanModal(true)
                        }}
                      >
                        Chỉnh sửa
                      </button>
                      <button
                        className={secondary}
                        onClick={() => handleTogglePlanStatus(p)}
                      >
                        {p.status === 'ACTIVE' ? 'Ngừng áp dụng' : 'Kích hoạt'}
                      </button>
                    </div>
                  </article>
                ))}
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
                          <td className="p-3 font-mono text-xs text-slate-400">{b.id}</td>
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
                  {!filteredBookings.length && (
                    <p className="py-12 text-center text-sm text-slate-400">Không có booking phù hợp.</p>
                  )}
                </div>
              </>
            )}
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
                value={memberForm.name}
                onChange={(e) => setMemberForm({ ...memberForm, name: e.target.value })}
              />
              <input
                className={input}
                type="email"
                placeholder="Email *"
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

        {/* THÔNG BÁO TOAST */}
        {notice && (
          <div
            role="status"
            className="fixed right-5 top-5 z-[60] rounded-xl border border-emerald-500/40 bg-slate-900 px-4 py-3 text-sm font-semibold text-emerald-400 shadow-2xl backdrop-blur-md"
          >
            {notice}
          </div>
        )}
      </div>
    </main>
  )
}
