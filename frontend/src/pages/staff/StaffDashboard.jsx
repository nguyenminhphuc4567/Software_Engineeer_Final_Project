import { useMemo, useState } from 'react'
import { mockPTs } from '../../data/mockPTs'
import { useAppData } from '../../context/AppDataContext'
import { fmtDate } from '../../utils/datetime'

const TABS = [
  ['overview', 'Tổng quan'], ['members', 'Hội viên'], ['customers', 'Khách hàng & chi tiêu'], ['pts', 'Huấn luyện viên'],
  ['plans', 'Membership'], ['bookings', 'Booking'],
]
const money = (n) => `${Number(n || 0).toLocaleString('vi-VN')} ₫`
const statusLabel = (s) => ({ ACTIVE: 'Đang hoạt động', LOCKED: 'Đã khóa', PENDING: 'Chờ duyệt', APPROVED: 'Đã duyệt', REJECTED: 'Từ chối', CONFIRMED: 'Đã xác nhận', COMPLETED: 'Hoàn thành', CANCELLED: 'Đã hủy', REJECTED_BOOKING: 'Bị từ chối', INACTIVE: 'Ngừng áp dụng' }[s] || s)

function downloadCSV(rows, filename) {
  const csv = '\uFEFF' + rows.map((row) => row.map((v) => `"${String(v ?? '').replaceAll('"', '""')}"`).join(',')).join('\r\n')
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }))
  const a = document.createElement('a'); a.href = url; a.download = filename; a.click()
  URL.revokeObjectURL(url)
}

const panel = 'rounded-2xl border border-slate-200 bg-white p-5 shadow-sm'
const button = 'rounded-xl px-3 py-2 text-sm font-semibold transition'
const primary = `${button} bg-emerald-600 text-white hover:bg-emerald-700`
const secondary = `${button} border border-slate-300 bg-white text-slate-700 hover:bg-slate-50`
const input = 'w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-emerald-500'

export default function StaffDashboard() {
  const {
    members, bookings, plans, staffAccounts, updateMember, addMember, updatePT, getPTStatus,
    getPTProfile, savePlan, updatePlanStatus, staffUpdateBooking, purchases, memberMemberships, loyaltyThresholds, updateLoyaltyThresholds,
  } = useAppData()
  const [tab, setTab] = useState('overview')
  const currentStaff = staffAccounts.find((x) => x.id === localStorage.getItem('staffId'))
  const allowedTabs = TABS.filter(([key]) => key === 'overview' || (key === 'customers' ? (currentStaff?.permissions || []).includes('members') : (currentStaff?.permissions || []).includes(key)))
  const canExportReports = (currentStaff?.permissions || []).includes('reports')
  const [search, setSearch] = useState('')
  const [bookingStatus, setBookingStatus] = useState('ALL')
  const [spendFilter, setSpendFilter] = useState('ALL')
  const [tierForm, setTierForm] = useState(loyaltyThresholds)
  const [notice, setNotice] = useState('')
  const [memberModal, setMemberModal] = useState(false)
  const [memberForm, setMemberForm] = useState({ name: '', email: '', phone: '' })
  const [planModal, setPlanModal] = useState(false)
  const [planForm, setPlanForm] = useState({ id: '', name: '', price: 0, durationDays: 30, ptSessions: 0, description: '', status: 'ACTIVE' })

  const activeMembers = members.filter((m) => m.status === 'ACTIVE').length
  const pendingPT = mockPTs.filter((pt) => getPTStatus(pt.id) === 'PENDING').length
  const pendingBookings = bookings.filter((b) => b.status === 'PENDING').length
  const filteredMembers = useMemo(() => members.filter((m) => `${m.name} ${m.email} ${m.phone} ${m.id}`.toLowerCase().includes(search.toLowerCase())), [members, search])
  const spendByMember = useMemo(() => members.map((m) => {
    const history = purchases.filter((p) => p.memberId === m.id)
    const total = history.filter((p) => p.status === 'PAID').reduce((sum, p) => sum + Number(p.amount || 0), 0)
    const membershipInfo = memberMemberships[m.id]
    const daysLeft = membershipInfo?.endDate ? Math.max(0, Math.ceil((new Date(`${membershipInfo.endDate}T23:59:59`) - new Date()) / 86400000)) : 0
    const thresholds = loyaltyThresholds || { silver: 5000000, gold: 15000000, platinum: 30000000 }
    const tier = total >= thresholds.platinum ? 'Platinum' : total >= thresholds.gold ? 'Gold' : total >= thresholds.silver ? 'Silver' : 'Bronze'
    return { ...m, history, total, membershipInfo, daysLeft, tier }
  }).filter((m) => `${m.name} ${m.email} ${m.phone} ${m.id}`.toLowerCase().includes(search.toLowerCase()))
    .filter((m) => spendFilter === 'ALL' || (spendFilter === 'UNDER_5M' ? m.total < 5000000 : m.tier === spendFilter)), [members, purchases, memberMemberships, loyaltyThresholds, search, spendFilter])

  const filteredPTs = mockPTs.filter((pt) => `${pt.name} ${pt.specialties.join(' ')}`.toLowerCase().includes(search.toLowerCase()))
  const filteredPlans = plans.filter((p) => `${p.name} ${p.description || ''}`.toLowerCase().includes(search.toLowerCase()))
  const filteredBookings = bookings.filter((b) => {
    const matchesText = `${b.id} ${b.memberName} ${b.ptName}`.toLowerCase().includes(search.toLowerCase())
    return matchesText && (bookingStatus === 'ALL' || b.status === bookingStatus)
  }).sort((a, b) => `${b.date}${b.start}`.localeCompare(`${a.date}${a.start}`))

  const notify = (message) => { setNotice(message); window.setTimeout(() => setNotice(''), 2800) }
  const run = (result, success) => notify(result?.ok ? success : result?.message || 'Thao tác không thành công.')

  const submitMember = (e) => {
    e.preventDefault()
    if (!memberForm.name.trim() || !memberForm.email.trim()) return notify('Vui lòng nhập họ tên và email.')
    run(addMember(memberForm), 'Đã thêm hội viên.')
    setMemberForm({ name: '', email: '', phone: '' }); setMemberModal(false)
  }
  const submitPlan = (e) => {
    e.preventDefault()
    run(savePlan(planForm), 'Đã lưu gói Membership.')
    setPlanModal(false)
  }

  const exportBookings = () => downloadCSV([
    ['Mã booking', 'Hội viên', 'PT', 'Ngày', 'Bắt đầu', 'Kết thúc', 'Trạng thái', 'Ghi chú'],
    ...filteredBookings.map((b) => [b.id, b.memberName, b.ptName, b.date, b.start, b.end, statusLabel(b.status), b.note]),
  ], 'fithub-bookings.csv')

  const exportCustomers = () => downloadCSV([
    ['Mã hội viên', 'Họ tên', 'Email', 'Điện thoại', 'Tổng chi tiêu đã thanh toán', 'Hạng', 'Gói hiện tại', 'Ngày hết hạn', 'Số ngày còn lại', 'Số giao dịch'],
    ...spendByMember.map((m) => [m.id, m.name, m.email, m.phone, m.total, m.tier, m.membershipInfo?.planName || '', m.membershipInfo?.endDate || '', m.daysLeft, m.history.length]),
  ], 'fithub-customer-spending.csv')

  return <main className="min-h-screen bg-slate-50 px-4 py-8 text-slate-800 md:px-8">
    <div className="mx-auto max-w-7xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-xs font-bold tracking-[.2em] text-emerald-700">FITHUB CENTER · STAFF SPACE</p><h1 className="mt-2 text-3xl font-black">Quản lý vận hành</h1><p className="mt-1 text-sm text-slate-500">Quản lý hội viên, huấn luyện viên, Membership và lịch đặt PT.</p></div>
        <span className="rounded-full bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-700">STAFF WORKSPACE</span>
      </header>

      <nav className="flex flex-wrap gap-2 rounded-2xl border border-slate-200 bg-white p-2">
        {allowedTabs.map(([key, label]) => <button key={key} onClick={() => { setTab(key); setSearch('') }} className={`${button} ${tab === key ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'}`}>{label}</button>)}
      </nav>

      {tab === 'overview' && <>
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[['Tổng hội viên', members.length, 'Tất cả tài khoản hội viên'], ['Hội viên hoạt động', activeMembers, 'Có thể sử dụng dịch vụ'], ['PT chờ duyệt', pendingPT, 'Hồ sơ cần xử lý'], ['Booking chờ xử lý', pendingBookings, 'Yêu cầu đặt lịch mới']].map(([label, value, hint]) => <article className={panel} key={label}><p className="text-sm text-slate-500">{label}</p><strong className="mt-2 block text-3xl font-black">{value}</strong><p className="mt-1 text-xs text-slate-400">{hint}</p></article>)}
        </section>
        <section className="grid gap-4 lg:grid-cols-2">
          <article className={panel}><h2 className="font-bold">Booking mới nhất</h2><div className="mt-4 space-y-3">{[...bookings].sort((a,b) => `${b.date}${b.start}`.localeCompare(`${a.date}${a.start}`)).slice(0,5).map((b) => <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3" key={b.id}><div><p className="text-sm font-semibold">{b.memberName} <span className="text-slate-400">· {b.ptName}</span></p><p className="text-xs text-slate-500">{fmtDate(b.date)} · {b.start}–{b.end}</p></div><span className="rounded-full bg-slate-100 px-3 py-1 text-xs">{statusLabel(b.status)}</span></div>)}</div><button className={`${secondary} mt-4`} onClick={() => setTab('bookings')}>Mở quản lý Booking →</button></article>
          <article className={panel}><h2 className="font-bold">Tác vụ cần chú ý</h2><div className="mt-4 space-y-3 text-sm"><button className="flex w-full justify-between rounded-xl bg-amber-50 p-3 text-left" onClick={() => setTab('pts')}>Hồ sơ PT chờ duyệt <strong>{pendingPT} →</strong></button><button className="flex w-full justify-between rounded-xl bg-blue-50 p-3 text-left" onClick={() => setTab('bookings')}>Booking chờ xử lý <strong>{pendingBookings} →</strong></button><button className="flex w-full justify-between rounded-xl bg-emerald-50 p-3 text-left" onClick={() => setTab('members')}>Danh sách hội viên <strong>{members.length} →</strong></button></div></article>
        </section>
      </>}

      {tab !== 'overview' && <section className={panel}>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-xl font-bold">{TABS.find(([key]) => key === tab)?.[1]}</h2><p className="mt-1 text-xs text-slate-500">Dữ liệu đang được chia sẻ qua AppDataContext và lưu trong localStorage.</p></div>
          <div className="flex flex-wrap gap-2"><input className={`${input} min-w-52`} placeholder="Tìm kiếm..." value={search} onChange={(e) => setSearch(e.target.value)} />
            {tab === 'members' && <button className={primary} onClick={() => setMemberModal(true)}>+ Thêm hội viên</button>}
            {tab === 'customers' && canExportReports && <button className={secondary} onClick={exportCustomers}>Xuất danh sách chi tiêu</button>}
            {tab === 'plans' && <button className={primary} onClick={() => { setPlanForm({ id: '', name: '', price: 0, durationDays: 30, ptSessions: 0, description: '', status: 'ACTIVE' }); setPlanModal(true) }}>+ Thêm gói</button>}
            {tab === 'bookings' && canExportReports && <button className={secondary} onClick={exportBookings}>Xuất CSV / Excel</button>}
          </div>
        </div>

        {tab === 'members' && <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm"><thead><tr className="border-b text-xs text-slate-500"><th className="p-3">Hội viên</th><th>Email</th><th>Điện thoại</th><th>Ngày tham gia</th><th>Trạng thái</th><th>Thao tác</th></tr></thead><tbody>{filteredMembers.map((m) => <tr className="border-b border-slate-100" key={m.id}><td className="p-3"><strong>{m.name}</strong><p className="text-xs text-slate-400">{m.id}</p></td><td>{m.email}</td><td>{m.phone || '—'}</td><td>{m.joinedAt ? fmtDate(m.joinedAt) : '—'}</td><td>{statusLabel(m.status)}</td><td><button className={secondary} onClick={() => { const name = window.prompt('Họ tên hội viên:', m.name); if (name === null) return; const email = window.prompt('Email:', m.email); if (email === null) return; const phone = window.prompt('Số điện thoại:', m.phone || ''); if (phone === null) return; run(updateMember(m.id, { name: name.trim(), email: email.trim(), phone: phone.trim() }), 'Đã cập nhật hội viên.') }}>Sửa</button><button className={secondary} onClick={() => run(updateMember(m.id, { status: m.status === 'ACTIVE' ? 'LOCKED' : 'ACTIVE' }), m.status === 'ACTIVE' ? 'Đã khóa hội viên.' : 'Đã mở khóa hội viên.')}>{m.status === 'ACTIVE' ? 'Khóa' : 'Mở khóa'}</button></td></tr>)}</tbody></table>{!filteredMembers.length && <p className="py-8 text-center text-sm text-slate-400">Không tìm thấy hội viên.</p>}</div>}

        {tab === 'customers' && <div className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-3">
            <article className="rounded-xl bg-emerald-50 p-4"><p className="text-xs font-semibold text-emerald-800">TỔNG CHI TIÊU ĐÃ THU</p><strong className="mt-2 block text-2xl text-emerald-900">{money(purchases.filter((p) => p.status === 'PAID').reduce((sum, p) => sum + Number(p.amount || 0), 0))}</strong></article>
            <article className="rounded-xl bg-slate-100 p-4"><p className="text-xs font-semibold text-slate-600">KHÁCH HÀNG CÓ GIAO DỊCH</p><strong className="mt-2 block text-2xl">{spendByMember.filter((m) => m.total > 0).length}</strong></article>
            <article className="rounded-xl bg-amber-50 p-4"><p className="text-xs font-semibold text-amber-800">KHÁCH HÀNG GOLD / PLATINUM</p><strong className="mt-2 block text-2xl text-amber-900">{spendByMember.filter((m) => ['Gold', 'Platinum'].includes(m.tier)).length}</strong></article>
          </div>
          <div className="flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 p-4">
            <label className="grid gap-1 text-xs font-semibold text-slate-600">Lọc theo mức chi tiêu
              <select className={input} value={spendFilter} onChange={(e) => setSpendFilter(e.target.value)}>
                <option value="ALL">Tất cả khách hàng</option><option value="UNDER_5M">Dưới 5 triệu</option><option value="Silver">Silver</option><option value="Gold">Gold</option><option value="Platinum">Platinum</option>
              </select>
            </label>
            <div className="text-xs text-slate-500">Chỉ tính giao dịch đã thanh toán; giao dịch chờ hoặc đã hoàn tiền không được cộng vào tổng chi tiêu.</div>
          </div>
          <div className="overflow-x-auto"><table className="w-full min-w-[1050px] text-left text-sm">
            <thead><tr className="border-b text-xs text-slate-500"><th className="p-3">Khách hàng</th><th>Liên hệ</th><th>Tổng chi tiêu</th><th>Hạng</th><th>Membership hiện tại</th><th>Hết hạn</th><th>Còn lại</th><th>Giao dịch</th></tr></thead>
            <tbody>{[...spendByMember].sort((a,b) => b.total-a.total).map((m) => <tr key={m.id} className="border-b border-slate-100 align-top">
              <td className="p-3"><strong>{m.name}</strong><p className="text-xs text-slate-400">{m.id}</p></td>
              <td>{m.email}<p className="text-xs text-slate-500">{m.phone || '—'}</p></td>
              <td className="font-bold text-emerald-700">{money(m.total)}</td>
              <td><span className={`rounded-full px-2.5 py-1 text-xs font-bold ${m.tier === 'Platinum' ? 'bg-violet-100 text-violet-700' : m.tier === 'Gold' ? 'bg-amber-100 text-amber-700' : m.tier === 'Silver' ? 'bg-slate-200 text-slate-700' : 'bg-orange-100 text-orange-800'}`}>{m.tier}</span></td>
              <td>{m.membershipInfo?.planName || 'Chưa có gói'}<p className="text-xs text-slate-500">{m.membershipInfo?.status === 'ACTIVE' ? 'Đang hoạt động' : m.membershipInfo?.status || 'Chưa ghi nhận'}</p></td>
              <td>{m.membershipInfo?.endDate ? fmtDate(m.membershipInfo.endDate) : '—'}</td>
              <td>{m.membershipInfo?.endDate ? `${m.daysLeft} ngày` : '—'}</td>
              <td><details className="max-w-64"><summary className="cursor-pointer font-semibold text-emerald-700">Xem {m.history.length} giao dịch</summary><div className="mt-2 space-y-2 rounded-lg bg-slate-50 p-2">{m.history.map((p) => <div key={p.id} className="border-b border-slate-200 pb-2 text-xs"><strong>{p.itemName}</strong><p>{fmtDate(p.paidAt)} · {money(p.amount)}</p><p className="text-slate-500">{statusLabel(p.status)} · {p.method}</p></div>)}{!m.history.length && <p className="text-xs text-slate-500">Chưa có giao dịch.</p>}</div></details></td>
            </tr>)}</tbody>
          </table>{!spendByMember.length && <p className="py-8 text-center text-sm text-slate-400">Không tìm thấy khách hàng phù hợp.</p>}</div>
          <div className="rounded-xl border border-slate-200 p-4">
            <h3 className="font-bold">Thiết lập ngưỡng khách hàng thân thiết</h3><p className="mt-1 text-xs text-slate-500">Ngưỡng áp dụng cho tổng chi tiêu đã thanh toán tích lũy.</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              {['silver','gold','platinum'].map((key) => <label key={key} className="grid gap-1 text-xs font-semibold capitalize text-slate-600">{key} (VNĐ)<input className={input} type="number" min="0" value={tierForm[key] ?? loyaltyThresholds[key]} onChange={(e) => setTierForm({ ...tierForm, [key]: e.target.value })}/></label>)}
            </div>
            <button className={`${primary} mt-3`} onClick={() => { const result = updateLoyaltyThresholds(tierForm); run(result, 'Đã cập nhật ngưỡng xếp hạng.'); }}>Lưu ngưỡng xếp hạng</button>
          </div>
        </div>}

        {tab === 'pts' && <div className="grid gap-4 md:grid-cols-2">{filteredPTs.map((pt) => { const status = getPTStatus(pt.id); const profile = getPTProfile(pt.id); const info = { ...pt, ...profile }; return <article className="rounded-xl border border-slate-200 p-4" key={pt.id}><div className="flex items-start justify-between gap-3"><div><h3 className="font-bold">{info.name}</h3><p className="text-xs text-slate-500">{info.experience} năm kinh nghiệm · {(info.specialties || []).join(', ')}</p><p className="mt-2 text-sm">{info.bio}</p><p className="mt-1 text-xs text-slate-500">Thông tin cập nhật: {profile.staffNote || 'Chưa có'}</p><p className="mt-2 text-xs text-slate-600">Booking: {bookings.filter((b) => b.ptId === pt.id).length} · Buổi hoàn thành: {bookings.filter((b) => b.ptId === pt.id && b.status === "COMPLETED").length} · Hội viên từng đặt: {new Set(bookings.filter((b) => b.ptId === pt.id).map((b) => b.memberId)).size}</p></div><span className="rounded-full bg-slate-100 px-3 py-1 text-xs">{statusLabel(status)}</span></div><div className="mt-4 flex flex-wrap gap-2">{status !== 'APPROVED' && <button className={primary} onClick={() => run(updatePT(pt.id, { status: 'APPROVED' }), 'Đã duyệt PT.')}>Duyệt hồ sơ</button>}{status === 'APPROVED' && <button className={secondary} onClick={() => run(updatePT(pt.id, { status: 'INACTIVE' }), 'Đã tạm ngưng PT.')}>Tạm ngưng</button>}{status === 'INACTIVE' && <button className={primary} onClick={() => run(updatePT(pt.id, { status: 'APPROVED' }), 'Đã kích hoạt PT.')}>Kích hoạt</button>}<button className={secondary} onClick={() => { const specialties = window.prompt('Chuyên môn (ngăn cách bằng dấu phẩy):', (info.specialties || []).join(', ')); if (specialties === null) return; const bio = window.prompt('Mô tả hồ sơ PT:', info.bio || ''); if (bio === null) return; const staffNote = window.prompt('Ghi chú nội bộ:', profile.staffNote || ''); if (staffNote === null) return; run(updatePT(pt.id, { specialties: specialties.split(',').map((x) => x.trim()).filter(Boolean), bio, staffNote }), 'Đã cập nhật hồ sơ PT.') }}>Sửa hồ sơ PT</button></div></article> })}</div>}

        {tab === 'plans' && <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{filteredPlans.map((p) => <article className="rounded-xl border border-slate-200 p-4" key={p.id}><div className="flex justify-between gap-2"><h3 className="font-bold">{p.name}</h3><span className="text-xs">{statusLabel(p.status)}</span></div><p className="mt-2 text-xl font-black text-emerald-700">{money(p.price)}</p><p className="text-sm text-slate-500">{p.durationDays} ngày · {p.ptSessions} buổi PT</p><p className="my-3 text-sm">{p.description}</p><div className="flex gap-2"><button className={secondary} onClick={() => { setPlanForm(p); setPlanModal(true) }}>Chỉnh sửa</button><button className={secondary} onClick={() => run(updatePlanStatus(p.id, p.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE'), p.status === 'ACTIVE' ? 'Đã ngừng gói.' : 'Đã kích hoạt gói.')}>{p.status === 'ACTIVE' ? 'Ngừng áp dụng' : 'Kích hoạt'}</button></div></article>)}</div>}

        {tab === 'bookings' && <><div className="mb-4 flex flex-wrap gap-2">{['ALL','PENDING','CONFIRMED','COMPLETED','CANCELLED','REJECTED'].map((s) => <button key={s} className={`${button} ${bookingStatus === s ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600'}`} onClick={() => setBookingStatus(s)}>{s === 'ALL' ? 'Tất cả' : statusLabel(s)}</button>)}</div><div className="overflow-x-auto"><table className="w-full min-w-[850px] text-left text-sm"><thead><tr className="border-b text-xs text-slate-500"><th className="p-3">Mã booking</th><th>Hội viên</th><th>PT</th><th>Ngày / giờ</th><th>Trạng thái</th><th>Thao tác Staff</th></tr></thead><tbody>{filteredBookings.map((b) => <tr className="border-b border-slate-100" key={b.id}><td className="p-3 font-mono text-xs">{b.id}</td><td>{b.memberName}</td><td>{b.ptName}</td><td>{fmtDate(b.date)}<p className="text-xs text-slate-500">{b.start}–{b.end}</p></td><td>{statusLabel(b.status)}</td><td>{['PENDING','CONFIRMED'].includes(b.status) ? <button className={`${button} bg-rose-50 text-rose-700`} onClick={() => { const reason = window.prompt('Lý do Staff hủy booking:'); if (reason?.trim()) run(staffUpdateBooking(b.id, { status: 'CANCELLED', staffNote: reason.trim() }), 'Đã hủy booking.') }}>Hủy booking</button> : <span className="text-xs text-slate-400">Không có thao tác</span>}</td></tr>)}</tbody></table>{!filteredBookings.length && <p className="py-8 text-center text-sm text-slate-400">Không có booking phù hợp.</p>}</div></>}
      </section>}

      {memberModal && <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/50 p-4"><form onSubmit={submitMember} className="w-full max-w-md space-y-3 rounded-2xl bg-white p-6 shadow-xl"><h2 className="text-xl font-bold">Thêm hội viên</h2><input className={input} placeholder="Họ và tên *" value={memberForm.name} onChange={(e) => setMemberForm({ ...memberForm, name: e.target.value })} /><input className={input} type="email" placeholder="Email *" value={memberForm.email} onChange={(e) => setMemberForm({ ...memberForm, email: e.target.value })} /><input className={input} placeholder="Số điện thoại" value={memberForm.phone} onChange={(e) => setMemberForm({ ...memberForm, phone: e.target.value })} /><div className="flex justify-end gap-2"><button type="button" className={secondary} onClick={() => setMemberModal(false)}>Đóng</button><button className={primary}>Lưu hội viên</button></div></form></div>}

      {planModal && <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/50 p-4"><form onSubmit={submitPlan} className="w-full max-w-lg space-y-3 rounded-2xl bg-white p-6 shadow-xl"><h2 className="text-xl font-bold">{planForm.id ? 'Chỉnh sửa gói Membership' : 'Thêm gói Membership'}</h2><input className={input} required placeholder="Tên gói" value={planForm.name} onChange={(e) => setPlanForm({ ...planForm, name: e.target.value })} /><div className="grid grid-cols-2 gap-3"><label className="text-xs">Giá (VNĐ)<input className={input} type="number" min="0" value={planForm.price} onChange={(e) => setPlanForm({ ...planForm, price: e.target.value })} /></label><label className="text-xs">Thời hạn (ngày)<input className={input} type="number" min="1" value={planForm.durationDays} onChange={(e) => setPlanForm({ ...planForm, durationDays: e.target.value })} /></label><label className="text-xs">Số buổi PT<input className={input} type="number" min="0" value={planForm.ptSessions} onChange={(e) => setPlanForm({ ...planForm, ptSessions: e.target.value })} /></label></div><textarea className={input} rows="3" placeholder="Mô tả / quyền lợi" value={planForm.description || ''} onChange={(e) => setPlanForm({ ...planForm, description: e.target.value })} /><div className="flex justify-end gap-2"><button type="button" className={secondary} onClick={() => setPlanModal(false)}>Đóng</button><button className={primary}>Lưu gói</button></div></form></div>}

      {notice && <div role="status" className="fixed right-5 top-5 z-[60] rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white shadow-xl">{notice}</div>}
    </div>
  </main>
}
