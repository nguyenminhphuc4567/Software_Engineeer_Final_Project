import { useMemo, useState } from 'react'
import { useAppData } from '../../context/AppDataContext'

const PERMISSIONS = [
  ['members', 'Quản lý hội viên'], ['pts', 'Quản lý huấn luyện viên'],
  ['plans', 'Quản lý Membership'], ['bookings', 'Quản lý Booking'], ['reports', 'Xem và xuất báo cáo'],
]
const emptyAccount = { id: '', name: '', email: '', phone: '', permissions: ['members', 'pts', 'plans', 'bookings', 'reports'] }
const emptyEmployee = { id: '', name: '', email: '', phone: '', employeeType: 'STAFF', employmentType: 'FULL_TIME', position: 'Nhân viên vận hành', status: 'ACTIVE', hourlyRate: 40000, baseSalary: 9000000, showRate: 180000 }
const input = 'w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-100'
const primary = 'rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50'
const secondary = 'rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50'
const money = (value) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(Number(value) || 0)
const monthNow = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}` }
const statusLabel = (status) => status === 'ACTIVE' ? 'Đang làm việc' : 'Tạm khóa'

function Metric({ label, value, hint, tone = 'violet' }) {
  const tones = { violet: 'bg-violet-50 text-violet-700', emerald: 'bg-emerald-50 text-emerald-700', amber: 'bg-amber-50 text-amber-700', blue: 'bg-sky-50 text-sky-700' }
  return <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><p className="text-sm font-medium text-slate-500">{label}</p><strong className="mt-2 block text-3xl font-black tracking-tight text-slate-950">{value}</strong><span className={`mt-3 inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${tones[tone]}`}>{hint}</span></article>
}

export default function AdminDashboard() {
  const { staffAccounts, saveStaffAccount, updateStaffAccount, employees, payrollRecords, saveEmployee, updateEmployee, savePayrollRecord } = useAppData()
  const [tab, setTab] = useState('overview')
  const [query, setQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState('ALL')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [month, setMonth] = useState(monthNow())
  const [accountForm, setAccountForm] = useState(emptyAccount)
  const [employeeForm, setEmployeeForm] = useState(emptyEmployee)
  const [accountModal, setAccountModal] = useState(false)
  const [employeeModal, setEmployeeModal] = useState(false)
  const [payrollDraft, setPayrollDraft] = useState({})
  const [notice, setNotice] = useState('')

  const notify = (message) => { setNotice(message); window.setTimeout(() => setNotice(''), 2800) }
  const staffCount = (employees || []).filter((x) => x.employeeType === 'STAFF').length
  const trainerCount = (employees || []).filter((x) => x.employeeType === 'PT').length
  const activeCount = (employees || []).filter((x) => x.status === 'ACTIVE').length
  const filteredEmployees = useMemo(() => (employees || []).filter((x) => {
    const haystack = `${x.name} ${x.email} ${x.phone || ''} ${x.position || ''}`.toLowerCase()
    const kindOk = typeFilter === 'ALL' || (typeFilter === 'PT' ? x.employeeType === 'PT' : x.employeeType === 'STAFF' && x.employmentType === typeFilter)
    const statusOk = statusFilter === 'ALL' || x.status === statusFilter
    return haystack.includes(query.toLowerCase()) && kindOk && statusOk
  }), [employees, query, typeFilter, statusFilter])

  const payrollRows = useMemo(() => employees.map((employee) => {
    const record = payrollRecords[`${employee.id}_${month}`] || {}
    const isTrainer = employee.employeeType === 'PT'
    const hoursWorked = Number(record.hoursWorked || 0)
    const showsTaught = Number(record.showsTaught || 0)
    const salary = isTrainer ? Number(employee.baseSalary || 0) + showsTaught * Number(employee.showRate || 0) : hoursWorked * Number(employee.hourlyRate || 0)
    return { ...employee, hoursWorked, showsTaught, salary, record }
  }), [employees, payrollRecords, month])
  const totalPayroll = payrollRows.reduce((sum, x) => sum + x.salary, 0)

  const openEmployee = (employee = null) => { setEmployeeForm(employee ? { ...emptyEmployee, ...employee } : { ...emptyEmployee }); setEmployeeModal(true) }
  const saveEmployeeForm = (e) => {
    e.preventDefault()
    const payload = { ...employeeForm }
    if (payload.employeeType === 'PT') { payload.employmentType = 'TRAINER'; payload.position = payload.position || 'Personal Trainer' }
    else { payload.employmentType = payload.employmentType === 'PART_TIME' ? 'PART_TIME' : 'FULL_TIME'; payload.position = payload.position || 'Nhân viên vận hành' }
    const result = saveEmployee(payload)
    if (result?.ok) { notify('Đã lưu hồ sơ nhân viên và cấu hình lương.'); setEmployeeModal(false) }
    else notify(result?.message || 'Không thể lưu hồ sơ.')
  }
  const toggleEmployeeStatus = (employee) => {
    const next = employee.status === 'ACTIVE' ? 'LOCKED' : 'ACTIVE'
    const result = updateEmployee(employee.id, { status: next })
    notify(result?.ok ? `Đã cập nhật trạng thái: ${statusLabel(next)}.` : 'Không thể cập nhật trạng thái.')
  }
  const openAccount = (account = null) => { setAccountForm(account ? { ...account, permissions: account.permissions || [] } : { ...emptyAccount }); setAccountModal(true) }
  const togglePermission = (key) => setAccountForm((old) => ({ ...old, permissions: old.permissions.includes(key) ? old.permissions.filter((x) => x !== key) : [...old.permissions, key] }))
  const saveAccount = (e) => {
    e.preventDefault()
    const result = saveStaffAccount(accountForm)
    if (result?.ok) { notify(accountForm.id ? 'Đã cập nhật tài khoản Staff.' : 'Đã tạo tài khoản Staff và thêm vào danh sách nhân sự.'); setAccountModal(false) }
    else notify(result?.message || 'Không thể lưu tài khoản.')
  }
  const toggleAccountStatus = (account) => {
    const next = account.status === 'ACTIVE' ? 'LOCKED' : 'ACTIVE'
    const result = updateStaffAccount(account.id, { status: next })
    notify(result?.ok ? 'Đã cập nhật trạng thái tài khoản.' : 'Không thể cập nhật tài khoản.')
  }
  const getDraft = (row) => payrollDraft[row.id] || { hoursWorked: row.hoursWorked, showsTaught: row.showsTaught }
  const setDraft = (id, key, value) => setPayrollDraft((old) => ({ ...old, [id]: { ...(old[id] || {}), [key]: value } }))
  const savePayroll = (row) => {
    const draft = getDraft(row)
    const result = savePayrollRecord(row.id, month, row.employeeType === 'PT' ? { showsTaught: Number(draft.showsTaught) } : { hoursWorked: Number(draft.hoursWorked) })
    if (result?.ok) { setPayrollDraft((old) => { const next = { ...old }; delete next[row.id]; return next }); notify(`Đã lưu công tháng ${month} cho ${row.name}.`) }
    else notify(result?.message || 'Không thể lưu công.')
  }
  const exportPayroll = () => {
    const rows = [
      ['Mã nhân viên', 'Họ tên', 'Nhóm', 'Loại nhân sự', 'Tháng', 'Số giờ', 'Lương/giờ', 'Lương cơ bản', 'Số buổi dạy', 'Giá/buổi', 'Tổng lương'],
      ...payrollRows.map((r) => [r.id, r.name, r.employeeType === 'PT' ? 'Huấn luyện viên' : 'Nhân viên vận hành', r.employmentType, month, r.hoursWorked, r.hourlyRate || 0, r.baseSalary || 0, r.showsTaught, r.showRate || 0, r.salary]),
    ]
    const csv = '\uFEFF' + rows.map((r) => r.map((v) => `"${String(v ?? '').replaceAll('"', '""')}"`).join(',')).join('\r\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }))
    const a = document.createElement('a'); a.href = url; a.download = `FitHub_BangLuong_${month}.csv`; a.click(); URL.revokeObjectURL(url)
  }

  return <div className="mx-auto max-w-[1440px] space-y-6">
    <section className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-bold tracking-[.2em] text-violet-700">FITHUB / ADMINISTRATION</p><h2 className="mt-2 text-3xl font-black tracking-tight text-slate-950">Quản trị nhân sự & tiền lương</h2><p className="mt-1 max-w-2xl text-sm text-slate-500">Quản lý danh sách nhân viên toàn trung tâm, loại hợp đồng, mức lương và dữ liệu tính lương theo tháng.</p></div><div className="rounded-2xl border border-violet-100 bg-violet-50 px-4 py-3"><p className="text-xs font-semibold text-violet-600">Kỳ lương đang xem</p><p className="mt-1 text-lg font-black text-violet-900">{month}</p></div></section>

    <nav className="flex flex-wrap gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-sm">
      {[['overview','Tổng quan'],['employees','Danh sách nhân viên'],['payroll','Lương & chấm công'],['accounts','Tài khoản Staff']].map(([key,label]) => <button key={key} onClick={() => setTab(key)} className={`rounded-xl px-4 py-2.5 text-sm font-semibold transition ${tab === key ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'}`}>{label}</button>)}
    </nav>

    {tab === 'overview' && <>
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><Metric label="Tổng nhân sự" value={employees.length} hint="Toàn bộ hồ sơ nhân viên"/><Metric label="Nhân viên vận hành" value={staffCount} hint="Full-time & Part-time" tone="blue"/><Metric label="Huấn luyện viên PT" value={trainerCount} hint="Lương cơ bản + buổi dạy" tone="emerald"/><Metric label="Đang làm việc" value={activeCount} hint="Tài khoản nhân sự hoạt động" tone="amber"/></section>
      <section className="grid gap-5 xl:grid-cols-[1.25fr_.75fr]">
        <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="text-lg font-bold text-slate-900">Danh sách nhân sự gần đây</h3><p className="mt-1 text-sm text-slate-500">Bao gồm nhân viên vận hành và huấn luyện viên.</p></div><button className={secondary} onClick={() => setTab('employees')}>Xem toàn bộ →</button></div><div className="mt-4 divide-y divide-slate-100">{employees.slice(0,5).map((x) => <div key={x.id} className="flex items-center justify-between gap-3 py-3"><div className="flex min-w-0 items-center gap-3"><div className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl text-sm font-bold ${x.employeeType === 'PT' ? 'bg-emerald-50 text-emerald-700' : 'bg-violet-50 text-violet-700'}`}>{x.name?.slice(0,1) || 'N'}</div><div className="min-w-0"><p className="truncate text-sm font-semibold text-slate-900">{x.name}</p><p className="truncate text-xs text-slate-500">{x.position} · {x.employeeType === 'PT' ? 'Huấn luyện viên' : x.employmentType === 'PART_TIME' ? 'Part-time' : 'Full-time'}</p></div></div><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${x.status === 'ACTIVE' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>{statusLabel(x.status)}</span></div>)}</div></article>
        <article className="rounded-2xl border border-violet-100 bg-gradient-to-br from-violet-50 to-white p-6 shadow-sm"><p className="text-xs font-bold tracking-wider text-violet-700">DỰ TOÁN QUỸ LƯƠNG</p><h3 className="mt-2 text-3xl font-black text-slate-950">{money(totalPayroll)}</h3><p className="mt-1 text-sm text-slate-500">Tổng lương tạm tính của kỳ {month}</p><div className="mt-5 space-y-3"><div className="flex justify-between text-sm"><span className="text-slate-600">Nhân viên vận hành</span><strong>{money(payrollRows.filter(x=>x.employeeType==='STAFF').reduce((s,x)=>s+x.salary,0))}</strong></div><div className="flex justify-between text-sm"><span className="text-slate-600">Huấn luyện viên PT</span><strong>{money(payrollRows.filter(x=>x.employeeType==='PT').reduce((s,x)=>s+x.salary,0))}</strong></div></div><button onClick={() => setTab('payroll')} className={`${primary} mt-6 w-full`}>Mở bảng lương tháng →</button></article>
      </section>
    </>}

    {tab === 'employees' && <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5"><div><h3 className="text-xl font-bold text-slate-900">Toàn bộ danh sách nhân viên</h3><p className="mt-1 text-sm text-slate-500">Quản lý hồ sơ, nhóm nhân sự và đơn giá lương áp dụng.</p></div><button className={primary} onClick={() => openEmployee()}>＋ Thêm nhân viên</button></div>
      <div className="grid gap-3 p-5 md:grid-cols-[1fr_210px_180px]"><input className={input} placeholder="Tìm tên, email, chức vụ..." value={query} onChange={e=>setQuery(e.target.value)}/><select className={input} value={typeFilter} onChange={e=>setTypeFilter(e.target.value)}><option value="ALL">Tất cả nhóm nhân sự</option><option value="FULL_TIME">Nhân viên Full-time</option><option value="PART_TIME">Nhân viên Part-time</option><option value="PT">Huấn luyện viên PT</option></select><select className={input} value={statusFilter} onChange={e=>setStatusFilter(e.target.value)}><option value="ALL">Mọi trạng thái</option><option value="ACTIVE">Đang làm việc</option><option value="LOCKED">Tạm khóa</option></select></div>
      <div className="overflow-x-auto"><table className="w-full min-w-[1050px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-5 py-3">Nhân viên</th><th className="px-4 py-3">Nhóm / loại</th><th className="px-4 py-3">Liên hệ</th><th className="px-4 py-3">Cơ chế lương</th><th className="px-4 py-3">Trạng thái</th><th className="px-5 py-3">Thao tác</th></tr></thead><tbody>{filteredEmployees.map((x)=><tr key={x.id} className="border-t border-slate-100 hover:bg-slate-50/70"><td className="px-5 py-4"><div className="flex items-center gap-3"><div className={`grid h-10 w-10 place-items-center rounded-full font-bold ${x.employeeType==='PT'?'bg-emerald-100 text-emerald-700':'bg-violet-100 text-violet-700'}`}>{x.name?.[0]}</div><div><p className="font-semibold text-slate-900">{x.name}</p><p className="text-xs text-slate-400">{x.id}</p></div></div></td><td className="px-4 py-4"><span className={`rounded-full px-2.5 py-1 text-xs font-bold ${x.employeeType==='PT'?'bg-emerald-50 text-emerald-700':'bg-violet-50 text-violet-700'}`}>{x.employeeType==='PT'?'Huấn luyện viên PT':x.employmentType==='PART_TIME'?'Nhân viên Part-time':'Nhân viên Full-time'}</span><p className="mt-1 text-xs text-slate-500">{x.position}</p></td><td className="px-4 py-4"><p>{x.email}</p><p className="text-xs text-slate-400">{x.phone || 'Chưa cập nhật'}</p></td><td className="px-4 py-4">{x.employeeType==='PT'?<><p className="font-semibold text-slate-800">{money(x.baseSalary)} / tháng</p><p className="text-xs text-slate-500">{money(x.showRate)} / buổi dạy</p></>:<><p className="font-semibold text-slate-800">{money(x.hourlyRate)} / giờ</p><p className="text-xs text-slate-500">Tính theo giờ làm thực tế</p></>}</td><td className="px-4 py-4"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${x.status==='ACTIVE'?'bg-emerald-50 text-emerald-700':'bg-slate-100 text-slate-500'}`}>{statusLabel(x.status)}</span></td><td className="px-5 py-4"><div className="flex gap-2"><button className={secondary} onClick={()=>openEmployee(x)}>Chỉnh sửa</button><button className={secondary} onClick={()=>toggleEmployeeStatus(x)}>{x.status==='ACTIVE'?'Tạm khóa':'Kích hoạt'}</button></div></td></tr>)}</tbody></table>{!filteredEmployees.length&&<p className="p-10 text-center text-sm text-slate-400">Không tìm thấy nhân viên phù hợp.</p>}</div>
      <p className="border-t border-slate-100 px-5 py-3 text-xs text-slate-400">Danh sách lấy từ hồ sơ Staff hiện có và danh sách PT mẫu trong dự án. Dữ liệu nhân sự bổ sung được lưu trong localStorage của trình duyệt.</p>
    </section>}

    {tab === 'payroll' && <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div><h3 className="text-xl font-bold text-slate-900">Bảng lương & chấm công</h3><p className="mt-1 text-sm text-slate-500">Số giờ, số buổi dạy và đơn giá được Admin tùy chỉnh theo từng nhân viên.</p></div><div className="flex flex-wrap gap-2"><label className="text-xs font-semibold text-slate-500">Kỳ lương<input type="month" className={`${input} mt-1 min-w-[160px]`} value={month} onChange={e=>{setMonth(e.target.value);setPayrollDraft({})}}/></label><button className={`${secondary} self-end`} onClick={exportPayroll}>↓ Xuất bảng lương CSV</button></div></div>
      <div className="grid gap-4 sm:grid-cols-3"><Metric label="Tổng dự toán lương" value={money(totalPayroll)} hint={`Kỳ ${month}`} tone="violet"/><Metric label="Nhân viên tính theo giờ" value={payrollRows.filter(x=>x.employeeType==='STAFF').length} hint="Full-time & Part-time" tone="blue"/><Metric label="PT tính theo tháng + buổi" value={payrollRows.filter(x=>x.employeeType==='PT').length} hint="Lương cơ bản + số buổi dạy" tone="emerald"/></div>
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"><div className="border-b border-slate-100 p-5"><h4 className="font-bold text-slate-900">Chi tiết tính lương tháng {month}</h4><p className="mt-1 text-xs text-slate-500">Nhập số giờ hoặc số buổi dạy rồi nhấn Lưu công. Muốn đổi đơn giá, vào Danh sách nhân viên → Chỉnh sửa.</p></div><div className="overflow-x-auto"><table className="w-full min-w-[1120px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-5 py-3">Nhân viên</th><th className="px-4 py-3">Cách tính</th><th className="px-4 py-3">Giờ làm / buổi dạy</th><th className="px-4 py-3">Đơn giá áp dụng</th><th className="px-4 py-3">Lương tạm tính</th><th className="px-5 py-3">Cập nhật</th></tr></thead><tbody>{payrollRows.map((r)=>{const draft=getDraft(r);const isPT=r.employeeType==='PT';return <tr key={r.id} className="border-t border-slate-100"><td className="px-5 py-4"><p className="font-semibold text-slate-900">{r.name}</p><p className="text-xs text-slate-500">{isPT?'Huấn luyện viên PT':r.employmentType==='PART_TIME'?'Part-time':'Full-time'}</p></td><td className="px-4 py-4">{isPT?'Lương tháng + buổi dạy':'Số giờ × đơn giá/giờ'}</td><td className="px-4 py-4"><label className="block max-w-[150px]"><span className="mb-1 block text-xs text-slate-400">{isPT?'Số buổi dạy':'Số giờ làm'}</span><input type="number" min="0" step="0.5" className={input} value={isPT?draft.showsTaught:draft.hoursWorked} onChange={e=>setDraft(r.id,isPT?'showsTaught':'hoursWorked',e.target.value)}/></label></td><td className="px-4 py-4">{isPT?<><p>{money(r.baseSalary)} / tháng</p><p className="text-xs text-slate-500">{money(r.showRate)} / buổi</p></>:<p>{money(r.hourlyRate)} / giờ</p>}</td><td className="px-4 py-4"><strong className="text-base text-slate-900">{money(isPT?Number(r.baseSalary||0)+Number(draft.showsTaught||0)*Number(r.showRate||0):Number(draft.hoursWorked||0)*Number(r.hourlyRate||0))}</strong></td><td className="px-5 py-4"><button className={primary} onClick={()=>savePayroll(r)}>Lưu công</button></td></tr>})}</tbody></table></div><div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50 px-5 py-4"><span className="text-sm text-slate-500">Tổng cộng ({payrollRows.length} nhân viên)</span><strong className="text-xl font-black text-violet-800">{money(totalPayroll)}</strong></div></div>
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900"><strong>Cách tính trong bản demo:</strong> Nhân viên Full-time/Part-time = số giờ làm × mức lương/giờ. Huấn luyện viên PT = lương cơ bản tháng + số buổi dạy × đơn giá/buổi. Đây là bảng dự toán nội bộ; chưa tính thuế, phụ cấp, bảo hiểm, khấu trừ hoặc phê duyệt bảng lương.</div>
    </section>}

    {tab === 'accounts' && <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"><div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5"><div><h3 className="text-xl font-bold text-slate-900">Tài khoản nhân viên vận hành</h3><p className="mt-1 text-sm text-slate-500">Quản lý đăng nhập và quyền nghiệp vụ Staff. Hồ sơ PT không có tài khoản Staff tại đây.</p></div><button className={primary} onClick={()=>openAccount()}>＋ Tạo tài khoản Staff</button></div><div className="overflow-x-auto"><table className="w-full min-w-[850px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-5 py-3">Nhân viên</th><th className="px-4 py-3">Liên hệ</th><th className="px-4 py-3">Quyền được cấp</th><th className="px-4 py-3">Trạng thái</th><th className="px-5 py-3">Thao tác</th></tr></thead><tbody>{staffAccounts.map(x=><tr key={x.id} className="border-t border-slate-100"><td className="px-5 py-4"><p className="font-semibold">{x.name}</p><p className="text-xs text-slate-400">{x.id}</p></td><td className="px-4 py-4">{x.email}<p className="text-xs text-slate-400">{x.phone||'—'}</p></td><td className="px-4 py-4"><div className="flex max-w-sm flex-wrap gap-1">{(x.permissions||[]).map(p=><span key={p} className="rounded-md bg-violet-50 px-2 py-1 text-[11px] text-violet-700">{PERMISSIONS.find(z=>z[0]===p)?.[1]||p}</span>)}</div></td><td className="px-4 py-4"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${x.status==='ACTIVE'?'bg-emerald-50 text-emerald-700':'bg-rose-50 text-rose-700'}`}>{x.status==='ACTIVE'?'Hoạt động':'Đã khóa'}</span></td><td className="px-5 py-4"><div className="flex gap-2"><button className={secondary} onClick={()=>openAccount(x)}>Sửa quyền</button><button className={secondary} onClick={()=>toggleAccountStatus(x)}>{x.status==='ACTIVE'?'Khóa':'Mở khóa'}</button></div></td></tr>)}</tbody></table></div></section>}

    {employeeModal && <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-slate-950/60 p-4"><form onSubmit={saveEmployeeForm} className="my-8 w-full max-w-2xl rounded-2xl bg-white p-6 shadow-2xl"><div className="flex items-start justify-between"><div><h3 className="text-xl font-bold text-slate-900">{employeeForm.id?'Cập nhật hồ sơ nhân viên':'Thêm nhân viên mới'}</h3><p className="mt-1 text-sm text-slate-500">Thiết lập loại nhân sự và cơ chế tính lương.</p></div><button type="button" onClick={()=>setEmployeeModal(false)} className="rounded-lg px-3 py-1 text-slate-500 hover:bg-slate-100">✕</button></div><div className="mt-5 grid gap-4 sm:grid-cols-2"><label className="text-sm font-semibold text-slate-700">Họ và tên<input required className={`${input} mt-1`} value={employeeForm.name} onChange={e=>setEmployeeForm({...employeeForm,name:e.target.value})}/></label><label className="text-sm font-semibold text-slate-700">Email<input required type="email" className={`${input} mt-1`} value={employeeForm.email} onChange={e=>setEmployeeForm({...employeeForm,email:e.target.value})}/></label><label className="text-sm font-semibold text-slate-700">Số điện thoại<input className={`${input} mt-1`} value={employeeForm.phone||''} onChange={e=>setEmployeeForm({...employeeForm,phone:e.target.value})}/></label><label className="text-sm font-semibold text-slate-700">Chức vụ<input className={`${input} mt-1`} value={employeeForm.position||''} onChange={e=>setEmployeeForm({...employeeForm,position:e.target.value})}/></label><label className="text-sm font-semibold text-slate-700 sm:col-span-2">Nhóm nhân sự<select className={`${input} mt-1`} value={employeeForm.employeeType==='PT'?'PT':employeeForm.employmentType} onChange={e=>setEmployeeForm({...employeeForm,employeeType:e.target.value==='PT'?'PT':'STAFF',employmentType:e.target.value==='PT'?'TRAINER':e.target.value,position:e.target.value==='PT'?'Personal Trainer':'Nhân viên vận hành'})}><option value="FULL_TIME">Nhân viên vận hành – Full-time</option><option value="PART_TIME">Nhân viên vận hành – Part-time</option><option value="PT">Huấn luyện viên – Personal Trainer</option></select></label></div>
      {employeeForm.employeeType==='PT'?<div className="mt-5 rounded-xl border border-emerald-100 bg-emerald-50/60 p-4"><h4 className="font-bold text-emerald-900">Cơ chế lương huấn luyện viên PT</h4><div className="mt-3 grid gap-3 sm:grid-cols-2"><label className="text-sm font-semibold text-slate-700">Lương cơ bản / tháng (VND)<input type="number" min="0" className={`${input} mt-1`} value={employeeForm.baseSalary} onChange={e=>setEmployeeForm({...employeeForm,baseSalary:e.target.value})}/></label><label className="text-sm font-semibold text-slate-700">Đơn giá mỗi buổi dạy (VND)<input type="number" min="0" className={`${input} mt-1`} value={employeeForm.showRate} onChange={e=>setEmployeeForm({...employeeForm,showRate:e.target.value})}/></label></div><p className="mt-2 text-xs text-emerald-800">Lương tháng = Lương cơ bản + Số buổi dạy trong tháng × Đơn giá/buổi.</p></div>:<div className="mt-5 rounded-xl border border-violet-100 bg-violet-50/60 p-4"><h4 className="font-bold text-violet-900">Cơ chế lương nhân viên vận hành</h4><label className="mt-3 block text-sm font-semibold text-slate-700">Mức lương theo giờ (VND/giờ)<input type="number" min="0" className={`${input} mt-1`} value={employeeForm.hourlyRate} onChange={e=>setEmployeeForm({...employeeForm,hourlyRate:e.target.value})}/></label><p className="mt-2 text-xs text-violet-800">Áp dụng riêng cho từng nhân viên Full-time hoặc Part-time. Tổng lương = Số giờ làm × Đơn giá/giờ.</p></div>}
      <div className="mt-6 flex justify-end gap-2"><button type="button" className={secondary} onClick={()=>setEmployeeModal(false)}>Hủy</button><button className={primary}>Lưu hồ sơ</button></div></form></div>}

    {accountModal && <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-slate-950/60 p-4"><form onSubmit={saveAccount} className="my-8 w-full max-w-xl rounded-2xl bg-white p-6 shadow-2xl"><div className="flex items-start justify-between"><div><h3 className="text-xl font-bold text-slate-900">{accountForm.id?'Cập nhật tài khoản Staff':'Tạo tài khoản Staff'}</h3><p className="mt-1 text-sm text-slate-500">Cấp quyền truy cập các phân hệ nghiệp vụ.</p></div><button type="button" onClick={()=>setAccountModal(false)} className="rounded-lg px-3 py-1 text-slate-500 hover:bg-slate-100">✕</button></div><div className="mt-5 grid gap-4 sm:grid-cols-2"><label className="text-sm font-semibold text-slate-700">Họ và tên<input required className={`${input} mt-1`} value={accountForm.name} onChange={e=>setAccountForm({...accountForm,name:e.target.value})}/></label><label className="text-sm font-semibold text-slate-700">Email<input required type="email" className={`${input} mt-1`} value={accountForm.email} onChange={e=>setAccountForm({...accountForm,email:e.target.value})}/></label><label className="text-sm font-semibold text-slate-700 sm:col-span-2">Số điện thoại<input className={`${input} mt-1`} value={accountForm.phone||''} onChange={e=>setAccountForm({...accountForm,phone:e.target.value})}/></label></div><div className="mt-5"><h4 className="text-sm font-bold text-slate-900">Quyền nghiệp vụ</h4><div className="mt-3 grid gap-2 sm:grid-cols-2">{PERMISSIONS.map(([key,label])=><label key={key} className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 p-3 text-sm text-slate-700"><input type="checkbox" checked={accountForm.permissions.includes(key)} onChange={()=>togglePermission(key)} className="h-4 w-4 accent-violet-600"/>{label}</label>)}</div></div><div className="mt-6 flex justify-end gap-2"><button type="button" className={secondary} onClick={()=>setAccountModal(false)}>Hủy</button><button className={primary}>Lưu tài khoản</button></div></form></div>}

    {notice&&<div role="status" className="fixed right-5 top-5 z-[70] max-w-sm rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white shadow-xl">{notice}</div>}
    <p className="text-xs leading-5 text-slate-400">Lưu ý: dữ liệu lương trong bản này là dữ liệu demo lưu tại localStorage trên trình duyệt. Đây chưa phải bảng lương chính thức; cần Backend, cơ sở dữ liệu, quy trình duyệt công và xác nhận chính sách tiền lương trước khi sử dụng thực tế.</p>
  </div>
}
