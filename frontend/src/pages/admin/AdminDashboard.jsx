import { useCallback, useEffect, useMemo, useState } from 'react'
import { api } from '../../services/http'

const PERMISSIONS = [
  ['members', 'Quản lý hội viên'],
  ['pts', 'Quản lý huấn luyện viên'],
  ['plans', 'Quản lý Membership'],
  ['bookings', 'Quản lý Booking'],
  ['reports', 'Xem và xuất báo cáo'],
]

const emptyAccount = {
  id: '',
  name: '',
  email: '',
  phone: '',
  title: 'Nhân viên vận hành',
  password: '',
  permissions: ['members', 'pts', 'plans', 'bookings', 'reports'],
}

const emptyEmployee = {
  id: '',
  accountId: null,
  name: '',
  email: '',
  phone: '',
  employeeType: 'STAFF',
  employmentType: 'FULL_TIME',
  position: 'Nhân viên vận hành',
  status: 'ACTIVE',
  hourlyRate: 40000,
  baseSalary: 9000000,
  showRate: 180000,
}

const emptyPlan = {
  id: '',
  name: '',
  price: 500000,
  durationDays: 30,
  ptSessions: 0,
  benefits: '',
  terms: 'Áp dụng trong toàn hệ thống FitHub',
  featured: false,
  isActive: true,
}

const panel =
  'rounded-2xl border border-slate-800 bg-slate-900/90 p-5 shadow-xl shadow-black/20 backdrop-blur-sm'
const button = 'rounded-xl px-4 py-2.5 text-sm font-semibold transition active:scale-[0.98]'
const primary = `${button} bg-emerald-500 text-slate-950 font-bold hover:bg-emerald-400 shadow-lg shadow-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-50`
const secondary = `${button} border border-slate-700 bg-slate-800/80 text-slate-200 hover:bg-slate-700 hover:text-white`
const input =
  'w-full rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 outline-none transition focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500'

const money = (value) =>
  new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(Number(value) || 0)

const monthNow = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

const statusLabel = (status) => (status === 'ACTIVE' ? 'Đang làm việc' : 'Tạm khóa')

function Metric({ label, value, hint, tone = 'emerald' }) {
  const tones = {
    emerald: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400',
    blue: 'border-sky-500/30 bg-sky-500/10 text-sky-400',
    amber: 'border-amber-500/30 bg-amber-500/10 text-amber-400',
    violet: 'border-purple-500/30 bg-purple-500/10 text-purple-400',
  }
  return (
    <article className={panel}>
      <p className="text-sm font-medium text-slate-400">{label}</p>
      <strong className="mt-2 block text-3xl font-black tracking-tight text-white">{value}</strong>
      <span
        className={`mt-3 inline-flex rounded-full border px-2.5 py-0.5 text-sm font-semibold ${tones[tone] || tones.emerald}`}
      >
        ● {hint}
      </span>
    </article>
  )
}

export default function AdminDashboard() {
  const [tab, setTab] = useState('overview')
  const [query, setQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState('ALL')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [month, setMonth] = useState(monthNow())

  // Real backend states
  const [employees, setEmployees] = useState([])
  const [payrollRecords, setPayrollRecords] = useState([])
  const [staffAccounts, setStaffAccounts] = useState([])
  const [plans, setPlans] = useState([])
  const [members, setMembers] = useState([])
  const [memberQuery, setMemberQuery] = useState('')
  const [memberToDelete, setMemberToDelete] = useState(null)
  const [deletingMember, setDeletingMember] = useState(false)

  // Forms and Modals
  const [accountForm, setAccountForm] = useState(emptyAccount)
  const [employeeForm, setEmployeeForm] = useState(emptyEmployee)
  const [planForm, setPlanForm] = useState(emptyPlan)
  const [accountModal, setAccountModal] = useState(false)
  const [employeeModal, setEmployeeModal] = useState(false)
  const [planModal, setPlanModal] = useState(false)

  const [payrollDraft, setPayrollDraft] = useState({})
  const [notice, setNotice] = useState('')

  const notify = useCallback((message) => {
    setNotice(message)
    window.setTimeout(() => setNotice(''), 3000)
  }, [])

  // Nạp dữ liệu thật từ Backend API
  const loadAllData = useCallback(
    async (targetMonth = month) => {
      try {
        const [empRes, staffRes, payRes, planRes, memberRes] = await Promise.allSettled([
          api.adminEmployees(),
          api.adminStaff(),
          api.adminPayroll(targetMonth),
          api.adminPlans(),
          api.adminMembers(),
        ])
        if (memberRes.status === 'fulfilled' && Array.isArray(memberRes.value)) {
          setMembers(memberRes.value)
        }

        if (empRes.status === 'fulfilled' && Array.isArray(empRes.value)) {
          setEmployees(empRes.value)
        }
        if (staffRes.status === 'fulfilled' && Array.isArray(staffRes.value)) {
          setStaffAccounts(
            staffRes.value.map((s) => ({
              id: s.id,
              name: s.fullName,
              email: s.email,
              phone: s.phone || '',
              title: s.title || 'Nhân viên vận hành',
              status: s.status,
              permissions: s.permissions || [],
              joinedDate: s.joinedDate,
            })),
          )
        }
        if (payRes.status === 'fulfilled' && Array.isArray(payRes.value)) {
          setPayrollRecords(payRes.value)
        }
        if (planRes.status === 'fulfilled' && Array.isArray(planRes.value)) {
          setPlans(planRes.value)
        }
      } catch (err) {
        console.error('Lỗi nạp dữ liệu Admin:', err)
        notify('Không thể đồng bộ toàn bộ dữ liệu từ máy chủ.')
      }
    },
    [month, notify],
  )

  useEffect(() => {
    loadAllData(month)
  }, [loadAllData, month])

  const handleMonthChange = async (newMonth) => {
    setMonth(newMonth)
    setPayrollDraft({})
  }

  const staffCount = (employees || []).filter((x) => x.employeeType === 'STAFF').length
  const ptAccounts = useMemo(
    () => (employees || []).filter((x) => x.employeeType === 'PT'),
    [employees],
  )
  const trainerCount = ptAccounts.length
  const activeCount = (employees || []).filter((x) => x.status === 'ACTIVE').length

  const filteredEmployees = useMemo(
    () =>
      (employees || []).filter((x) => {
        const haystack = `${x.name} ${x.email} ${x.phone || ''} ${x.position || ''}`.toLowerCase()
        const kindOk =
          typeFilter === 'ALL' ||
          (typeFilter === 'PT'
            ? x.employeeType === 'PT'
            : x.employeeType === 'STAFF' && x.employmentType === typeFilter)
        const statusOk = statusFilter === 'ALL' || x.status === statusFilter
        return haystack.includes(query.toLowerCase()) && kindOk && statusOk
      }),
    [employees, query, typeFilter, statusFilter],
  )

  const payrollRows = useMemo(
    () =>
      (employees || []).map((employee) => {
        const accountId = employee.accountId || Number(String(employee.id).replace(/\D/g, ''))
        const record =
          (payrollRecords || []).find((p) => Number(p.accountId) === Number(accountId)) || {}
        const isTrainer = employee.employeeType === 'PT'
        const hoursWorked = record.hoursWorked != null ? Number(record.hoursWorked) : 0
        const showsTaught = record.showsTaught != null ? Number(record.showsTaught) : 0
        const salary = isTrainer
          ? Number(employee.baseSalary || 0) + showsTaught * Number(employee.showRate || 0)
          : hoursWorked * Number(employee.hourlyRate || 0)
        return { ...employee, accountId, hoursWorked, showsTaught, salary, record }
      }),
    [employees, payrollRecords],
  )

  const totalPayroll = payrollRows.reduce((sum, x) => sum + x.salary, 0)

  // Xử lý Hồ sơ nhân sự & Tạo tài khoản PT
  const openEmployee = (employee = null, employeeType = 'STAFF') => {
    setEmployeeForm(
      employee
        ? { ...emptyEmployee, ...employee }
        : {
            ...emptyEmployee,
            employeeType,
            employmentType: employeeType === 'PT' ? 'TRAINER' : 'FULL_TIME',
            position: employeeType === 'PT' ? 'Personal Trainer' : 'Nhân viên vận hành',
            baseSalary: employeeType === 'PT' ? 5000000 : 9000000,
          },
    )
    setEmployeeModal(true)
  }

  const saveEmployeeForm = async (e) => {
    e.preventDefault()
    const isPT = employeeForm.employeeType === 'PT'
    const accountId = employeeForm.accountId || Number(String(employeeForm.id).replace(/\D/g, ''))

    try {
      if (accountId) {
        // Cập nhật nhân viên đã có
        const payload = {
          accountId,
          name: employeeForm.name,
          email: employeeForm.email,
          phone: employeeForm.phone,
          employeeType: employeeForm.employeeType,
          employmentType: isPT ? 'TRAINER' : employeeForm.employmentType || 'FULL_TIME',
          position: employeeForm.position || (isPT ? 'Personal Trainer' : 'Nhân viên vận hành'),
          baseSalary: Number(employeeForm.baseSalary) || 0,
          hourlyRate: Number(employeeForm.hourlyRate) || 0,
          showRate: Number(employeeForm.showRate) || 0,
          status: employeeForm.status || 'ACTIVE',
        }
        await api.updateAdminEmployee(accountId, payload)
        notify(`Đã cập nhật hồ sơ ${employeeForm.name} và cấu hình lương trên máy chủ.`)
      } else if (isPT) {
        // Tạo mới tài khoản và hồ sơ PT
        if (!employeeForm.password || employeeForm.password.length < 8) {
          notify('Vui lòng nhập mật khẩu tối thiểu 8 ký tự cho HLV mới.')
          return
        }
        const specs = (employeeForm.specialties || 'Gym, Thể hình, Giảm cân')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
        const ptPayload = {
          name: employeeForm.name.trim(),
          email: employeeForm.email.trim(),
          phone: employeeForm.phone.trim(),
          password: employeeForm.password,
          specialties: specs.length ? specs : ['Gym', 'Fitness'],
          gender: employeeForm.gender || 'MALE',
          price: Number(employeeForm.price) || 250000,
          experienceYears: Number(employeeForm.experienceYears) || 2,
          baseSalary: Number(employeeForm.baseSalary) || 5000000,
          showRate: Number(employeeForm.showRate) || 180000,
        }
        await api.createAdminPt(ptPayload)
        notify(
          `Đã tạo thành công tài khoản HLV ${employeeForm.name}! HLV có thể đăng nhập ngay với email và mật khẩu vừa tạo.`,
        )
      } else {
        notify(
          'Hãy tạo tài khoản Staff trong tab “Tài khoản Staff” trước. Muốn tạo PT mới, chọn tab “Tài khoản PT” hoặc nhấn “Tạo tài khoản PT”.',
        )
        return
      }
      setEmployeeModal(false)
      const updated = await api.adminEmployees()
      if (Array.isArray(updated)) setEmployees(updated)
    } catch (err) {
      notify(err.message || 'Không thể lưu hồ sơ nhân viên.')
    }
  }

  const toggleEmployeeStatus = async (employee) => {
    const next = employee.status === 'ACTIVE' ? 'LOCKED' : 'ACTIVE'
    const accountId = employee.accountId || Number(String(employee.id).replace(/\D/g, ''))
    try {
      if (employee.employeeType === 'PT' && accountId) {
        await api.updateAdminPtStatus(accountId, next === 'ACTIVE')
      }
      if (accountId) {
        await api.updateAdminEmployee(accountId, {
          ...employee,
          status: next,
        })
      }
      notify(`Đã cập nhật trạng thái ${employee.name}: ${statusLabel(next)}.`)
      const updated = await api.adminEmployees()
      if (Array.isArray(updated)) setEmployees(updated)
    } catch (err) {
      notify(err.message || 'Không thể cập nhật trạng thái nhân sự.')
    }
  }

  // Xử lý Tài khoản Staff
  const openAccount = (account = null) => {
    setAccountForm(
      account ? { ...account, permissions: account.permissions || [] } : { ...emptyAccount },
    )
    setAccountModal(true)
  }

  const togglePermission = (key) =>
    setAccountForm((old) => ({
      ...old,
      permissions: old.permissions.includes(key)
        ? old.permissions.filter((x) => x !== key)
        : [...old.permissions, key],
    }))

  const saveAccount = async (e) => {
    e.preventDefault()
    try {
      if (accountForm.id) {
        await api.updateAdminStaff(accountForm.id, {
          fullName: accountForm.name.trim(),
          email: accountForm.email.trim().toLowerCase(),
          phone: (accountForm.phone || '').trim(),
          title: (accountForm.title || 'Nhân viên vận hành').trim(),
          permissions: accountForm.permissions,
        })
        notify('Đã cập nhật thông tin và quyền tài khoản Staff.')
      } else {
        await api.createAdminStaff({
          fullName: accountForm.name,
          email: accountForm.email,
          phone: accountForm.phone || '0900000000',
          password: accountForm.password || 'Staff@123456',
          title: accountForm.title || 'Nhân viên vận hành',
          permissions: accountForm.permissions,
        })
        notify('Đã tạo tài khoản Staff mới trên máy chủ.')
      }
      setAccountModal(false)
      const [staffRes, empRes] = await Promise.allSettled([api.adminStaff(), api.adminEmployees()])
      if (staffRes.status === 'fulfilled' && Array.isArray(staffRes.value)) {
        setStaffAccounts(
          staffRes.value.map((s) => ({
            id: s.id,
            name: s.fullName,
            email: s.email,
            phone: s.phone || '',
            title: s.title || 'Nhân viên vận hành',
            status: s.status,
            permissions: s.permissions || [],
            joinedDate: s.joinedDate,
          })),
        )
      }
      if (empRes.status === 'fulfilled' && Array.isArray(empRes.value)) {
        setEmployees(empRes.value)
      }
    } catch (err) {
      notify(err.message || 'Không thể lưu tài khoản Staff.')
    }
  }

  const toggleAccountStatus = async (account) => {
    const next = account.status === 'ACTIVE' ? 'LOCKED' : 'ACTIVE'
    try {
      await api.updateAdminStaffStatus(account.id, next)
      notify(`Đã cập nhật trạng thái tài khoản Staff: ${statusLabel(next)}.`)
      const staffRes = await api.adminStaff()
      if (Array.isArray(staffRes)) {
        setStaffAccounts(
          staffRes.map((s) => ({
            id: s.id,
            name: s.fullName,
            email: s.email,
            phone: s.phone || '',
            title: s.title || 'Nhân viên vận hành',
            status: s.status,
            permissions: s.permissions || [],
            joinedDate: s.joinedDate,
          })),
        )
      }
    } catch (err) {
      notify(err.message || 'Không thể cập nhật trạng thái tài khoản.')
    }
  }

  // Xử lý Hội viên
  const reloadMembers = async () => {
    try {
      const res = await api.adminMembers()
      if (Array.isArray(res)) setMembers(res)
    } catch (err) {
      notify(err.message || 'Không thể tải danh sách hội viên.')
    }
  }

  const confirmDeleteMember = async () => {
    if (!memberToDelete) return
    setDeletingMember(true)
    try {
      const res = await api.deleteAdminMember(memberToDelete.id)
      setMembers((old) => old.filter((m) => m.id !== memberToDelete.id))
      notify(res?.message || `Đã xóa hội viên ${memberToDelete.name}.`)
      setMemberToDelete(null)
    } catch (err) {
      notify(err.message || 'Không thể xóa hội viên.')
      reloadMembers()
    } finally {
      setDeletingMember(false)
    }
  }

  const filteredMembers = members.filter((m) => {
    const q = memberQuery.trim().toLowerCase()
    if (!q) return true
    return [m.name, m.email, m.phone, String(m.id)].some((v) =>
      String(v || '').toLowerCase().includes(q),
    )
  })

  // Xử lý Bảng lương
  const getDraft = (row) =>
    payrollDraft[row.id] || { hoursWorked: row.hoursWorked, showsTaught: row.showsTaught }

  const setDraft = (id, key, value) =>
    setPayrollDraft((old) => ({ ...old, [id]: { ...(old[id] || {}), [key]: value } }))

  const savePayroll = async (row) => {
    const draft = getDraft(row)
    const isTrainer = row.employeeType === 'PT'
    const hoursWorked = isTrainer ? 0 : Number(draft.hoursWorked || 0)
    const showsTaught = isTrainer ? Number(draft.showsTaught || 0) : 0
    const netSalary = isTrainer
      ? Number(row.baseSalary || 0) + showsTaught * Number(row.showRate || 0)
      : hoursWorked * Number(row.hourlyRate || 0)

    try {
      await api.saveAdminPayroll({
        accountId: row.accountId,
        month,
        hoursWorked,
        showsTaught,
        baseSalary: row.baseSalary,
        netSalary,
        status: 'CONFIRMED',
      })
      setPayrollDraft((old) => {
        const next = { ...old }
        delete next[row.id]
        return next
      })
      notify(`Đã lưu công tháng ${month} cho ${row.name}.`)
      const updated = await api.adminPayroll(month)
      if (Array.isArray(updated)) setPayrollRecords(updated)
    } catch (err) {
      notify(err.message || 'Không thể lưu công lên máy chủ.')
    }
  }

  const exportPayroll = () => {
    const rows = [
      [
        'Mã nhân viên',
        'Họ tên',
        'Nhóm',
        'Loại nhân sự',
        'Tháng',
        'Số giờ',
        'Lương/giờ',
        'Lương cơ bản',
        'Số buổi dạy',
        'Giá/buổi',
        'Tổng lương',
      ],
      ...payrollRows.map((r) => [
        r.id,
        r.name,
        r.employeeType === 'PT' ? 'Huấn luyện viên' : 'Nhân viên vận hành',
        r.employmentType,
        month,
        r.hoursWorked,
        r.hourlyRate || 0,
        r.baseSalary || 0,
        r.showsTaught,
        r.showRate || 0,
        r.salary,
      ]),
    ]
    const csv = rows
      .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','))
      .join('\n')
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `FitHub_BangLuong_${month}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  // Xử lý Gói Membership
  const openPlan = (plan = null) => {
    setPlanForm(
      plan
        ? {
            ...plan,
            benefits: Array.isArray(plan.benefits) ? plan.benefits.join(', ') : plan.benefits || '',
          }
        : { ...emptyPlan },
    )
    setPlanModal(true)
  }

  const savePlan = async (e) => {
    e.preventDefault()
    const payload = {
      name: planForm.name.trim(),
      price: Number(planForm.price) || 0,
      durationDays: Number(planForm.durationDays) || 30,
      ptSessions: Number(planForm.ptSessions) || 0,
      benefits:
        typeof planForm.benefits === 'string'
          ? planForm.benefits
              .split(',')
              .map((x) => x.trim())
              .filter(Boolean)
          : planForm.benefits || [],
      terms: planForm.terms || '',
      featured: Boolean(planForm.featured),
      isActive: planForm.isActive !== false,
    }

    try {
      if (planForm.id) {
        await api.updateAdminPlan(planForm.id, payload)
        notify('Đã cập nhật gói Membership trên máy chủ.')
      } else {
        await api.createAdminPlan(payload)
        notify('Đã tạo gói Membership mới trên máy chủ.')
      }
      setPlanModal(false)
      const updated = await api.adminPlans()
      if (Array.isArray(updated)) setPlans(updated)
    } catch (err) {
      notify(err.message || 'Không thể lưu gói Membership.')
    }
  }

  const togglePlanStatus = async (plan) => {
    const next = !plan.isActive
    try {
      await api.updateAdminPlanStatus(plan.id, next)
      notify(`Đã ${next ? 'kích hoạt' : 'ngừng áp dụng'} gói ${plan.name}.`)
      const updated = await api.adminPlans()
      if (Array.isArray(updated)) setPlans(updated)
    } catch (err) {
      notify(err.message || 'Không thể cập nhật trạng thái gói.')
    }
  }

  return (
    <div className="mx-auto max-w-[1440px] space-y-6">
      {/* Header khu vực Quản trị */}
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-bold tracking-[.2em] text-emerald-400">
            FITHUB / ADMINISTRATION
          </p>
          <h2 className="mt-1 text-3xl font-black tracking-tight text-white">Quản trị trung tâm</h2>
          <p className="mt-1 max-w-2xl text-sm text-slate-400">
            Quản trị toàn diện nhân sự, tiền lương, tài khoản Staff, tài khoản PT và gói tập
            Membership.
          </p>
        </div>
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-5 py-3 shadow-lg">
          <p className="text-sm font-semibold text-emerald-400">Kỳ lương đang xem</p>
          <p className="mt-1 text-xl font-black text-white">{month}</p>
        </div>
      </section>

      {/* Điều hướng Tabs */}
      <nav className="flex flex-wrap gap-2 rounded-2xl border border-slate-800 bg-slate-900/90 p-2 shadow-lg">
        {[
          ['overview', 'Tổng quan'],
          ['employees', 'Danh sách nhân viên'],
          ['payroll', 'Lương & chấm công'],
          ['accounts', 'Tài khoản Staff'],
          ['pt-accounts', 'Tài khoản PT'],
          ['members', 'Hội viên'],
          ['plans', 'Gói Membership'],
        ].map(([key, label]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
              tab === key
                ? 'bg-emerald-500 text-slate-950 font-bold shadow-md shadow-emerald-500/20'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            {label}
          </button>
        ))}
      </nav>

      {/* TAB TỔNG QUAN */}
      {tab === 'overview' && (
        <>
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Metric
              label="Tổng nhân sự"
              value={employees.length}
              hint="Toàn bộ hồ sơ nhân viên"
              tone="emerald"
            />
            <Metric
              label="Nhân viên vận hành"
              value={staffCount}
              hint="Full-time & Part-time"
              tone="blue"
            />
            <Metric
              label="Huấn luyện viên PT"
              value={trainerCount}
              hint="Lương cơ bản + buổi dạy"
              tone="emerald"
            />
            <Metric
              label="Đang làm việc"
              value={activeCount}
              hint="Tài khoản nhân sự hoạt động"
              tone="amber"
            />
          </section>

          <section className="grid gap-5 xl:grid-cols-[1.25fr_.75fr]">
            <article className={panel}>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
                <div>
                  <h3 className="text-lg font-bold text-white">Danh sách nhân sự gần đây</h3>
                  <p className="mt-0.5 text-sm text-slate-400">
                    Bao gồm nhân viên vận hành và huấn luyện viên.
                  </p>
                </div>
                <button className={secondary} onClick={() => setTab('employees')}>
                  Xem toàn bộ →
                </button>
              </div>
              <div className="mt-4 divide-y divide-slate-800/60">
                {employees.slice(0, 5).map((x) => (
                  <div key={x.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <div
                        className={`grid h-10 w-10 shrink-0 place-items-center rounded-full font-bold ${
                          x.employeeType === 'PT'
                            ? 'border border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                            : 'border border-sky-500/30 bg-sky-500/10 text-sky-400'
                        }`}
                      >
                        {x.name?.[0] || 'N'}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-white">{x.name}</p>
                        <p className="truncate text-sm text-slate-400">
                          {x.position} ·{' '}
                          {x.employeeType === 'PT' ? 'Huấn luyện viên' : x.employmentType}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-sm font-semibold ${
                        x.status === 'ACTIVE'
                          ? 'border border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                          : 'border border-rose-500/30 bg-rose-500/10 text-rose-400'
                      }`}
                    >
                      {statusLabel(x.status)}
                    </span>
                  </div>
                ))}
              </div>
            </article>

            <article className={panel}>
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <h3 className="text-lg font-bold text-white">Dự toán quỹ lương kỳ {month}</h3>
                <span className="text-sm font-semibold text-emerald-400">Ước tính tự động</span>
              </div>
              <div className="mt-5 space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-400">Nhân viên tính theo giờ</span>
                  <strong className="text-slate-200">
                    {money(
                      payrollRows
                        .filter((x) => x.employeeType === 'STAFF')
                        .reduce((s, x) => s + x.salary, 0),
                    )}
                  </strong>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-400">Huấn luyện viên PT</span>
                  <strong className="text-slate-200">
                    {money(
                      payrollRows
                        .filter((x) => x.employeeType === 'PT')
                        .reduce((s, x) => s + x.salary, 0),
                    )}
                  </strong>
                </div>
                <div className="border-t border-slate-800 pt-3">
                  <div className="flex justify-between">
                    <span className="font-bold text-white">Tổng dự toán tháng</span>
                    <strong className="text-xl font-black text-emerald-400">
                      {money(totalPayroll)}
                    </strong>
                  </div>
                </div>
              </div>
              <button onClick={() => setTab('payroll')} className={`${primary} mt-6 w-full`}>
                Mở bảng lương tháng →
              </button>
            </article>
          </section>
        </>
      )}

      {/* TAB DANH SÁCH NHÂN VIÊN */}
      {tab === 'employees' && (
        <section className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/90 shadow-xl">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 p-5">
            <div>
              <h3 className="text-xl font-bold text-white">Toàn bộ danh sách nhân viên</h3>
              <p className="mt-1 text-sm text-slate-400">
                Quản lý hồ sơ, nhóm nhân sự và đơn giá lương áp dụng.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button className={secondary} onClick={() => openEmployee(null, 'STAFF')}>
                ＋ Thêm nhân viên
              </button>
              <button className={primary} onClick={() => openEmployee(null, 'PT')}>
                ＋ Tạo tài khoản PT
              </button>
            </div>
          </div>
          <div className="grid gap-3 p-5 md:grid-cols-[1fr_210px_180px]">
            <input
              className={input}
              placeholder="🔍 Tìm tên, email, chức vụ..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <select
              className={input}
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
            >
              <option value="ALL">Tất cả nhóm nhân sự</option>
              <option value="FULL_TIME">Nhân viên Full-time</option>
              <option value="PART_TIME">Nhân viên Part-time</option>
              <option value="PT">Huấn luyện viên PT</option>
            </select>
            <select
              className={input}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="ALL">Mọi trạng thái</option>
              <option value="ACTIVE">Đang làm việc</option>
              <option value="LOCKED">Tạm khóa</option>
            </select>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1050px] text-left text-sm">
              <thead className="bg-slate-950/80 text-sm uppercase tracking-wide text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="px-5 py-3">Nhân viên</th>
                  <th className="px-4 py-3">Nhóm / loại</th>
                  <th className="px-4 py-3">Liên hệ</th>
                  <th className="px-4 py-3">Cơ chế lương</th>
                  <th className="px-4 py-3">Trạng thái</th>
                  <th className="px-5 py-3">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {filteredEmployees.map((x) => (
                  <tr
                    key={x.id}
                    className="border-t border-slate-800/60 hover:bg-slate-800/30 transition"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div
                          className={`grid h-10 w-10 place-items-center rounded-full font-bold ${
                            x.employeeType === 'PT'
                              ? 'border border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                              : 'border border-sky-500/30 bg-sky-500/10 text-sky-400'
                          }`}
                        >
                          {x.name?.[0] || 'N'}
                        </div>
                        <div>
                          <p className="font-semibold text-white">{x.name}</p>
                          <p className="text-sm text-slate-400">{x.position}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <span className="font-medium text-slate-200">
                        {x.employeeType === 'PT'
                          ? 'Huấn luyện viên PT'
                          : x.employmentType === 'PART_TIME'
                            ? 'Part-time'
                            : 'Full-time'}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-sm text-slate-300">
                      <p>{x.email}</p>
                      <p className="text-slate-400">{x.phone || '—'}</p>
                    </td>
                    <td className="px-4 py-4">
                      {x.employeeType === 'PT' ? (
                        <div>
                          <p className="text-sm text-slate-400">
                            Lương cứng: {money(x.baseSalary)}
                          </p>
                          <p className="text-sm font-semibold text-emerald-400">
                            +{money(x.showRate)} / buổi
                          </p>
                        </div>
                      ) : (
                        <p className="text-sm font-semibold text-sky-400">
                          {money(x.hourlyRate)} / giờ
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-4">
                      <span
                        className={`rounded-full px-2.5 py-1 text-sm font-semibold ${
                          x.status === 'ACTIVE'
                            ? 'border border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                            : 'border border-rose-500/30 bg-rose-500/10 text-rose-400'
                        }`}
                      >
                        {statusLabel(x.status)}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex gap-2">
                        <button className={secondary} onClick={() => openEmployee(x)}>
                          Sửa
                        </button>
                        <button className={secondary} onClick={() => toggleEmployeeStatus(x)}>
                          {x.status === 'ACTIVE' ? 'Khóa' : 'Mở'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB LƯƠNG & CHẤM CÔNG */}
      {tab === 'payroll' && (
        <section className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900/90 p-5">
            <div>
              <h3 className="text-xl font-bold text-white">Chấm công & tính lương</h3>
              <p className="mt-1 text-sm text-slate-400">
                Nhập số giờ hoặc số buổi dạy thực tế trong tháng để hệ thống tự động tính lương.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <label className="text-sm font-semibold text-slate-300">
                Kỳ lương
                <input
                  type="month"
                  className={`${input} mt-1 min-w-[160px]`}
                  value={month}
                  onChange={(e) => handleMonthChange(e.target.value)}
                />
              </label>
              <button className={`${secondary} self-end`} onClick={exportPayroll}>
                ↓ Xuất bảng lương CSV
              </button>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <Metric
              label="Tổng dự toán lương"
              value={money(totalPayroll)}
              hint={`Kỳ ${month}`}
              tone="emerald"
            />
            <Metric
              label="Nhân viên tính theo giờ"
              value={payrollRows.filter((x) => x.employeeType === 'STAFF').length}
              hint="Full-time & Part-time"
              tone="blue"
            />
            <Metric
              label="PT tính theo tháng + buổi"
              value={payrollRows.filter((x) => x.employeeType === 'PT').length}
              hint="Lương cơ bản + số buổi dạy"
              tone="emerald"
            />
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/90 shadow-xl">
            <div className="border-b border-slate-800 p-5">
              <h4 className="font-bold text-white">Chi tiết tính lương tháng {month}</h4>
              <p className="mt-1 text-sm text-slate-400">
                Nhập số giờ hoặc số buổi dạy rồi nhấn Lưu công. Muốn đổi đơn giá, vào Danh sách nhân
                viên → Chỉnh sửa.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1120px] text-left text-sm">
                <thead className="bg-slate-950/80 text-sm uppercase tracking-wide text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="px-5 py-3">Nhân viên</th>
                    <th className="px-4 py-3">Cách tính</th>
                    <th className="px-4 py-3">Giờ làm / buổi dạy</th>
                    <th className="px-4 py-3">Đơn giá áp dụng</th>
                    <th className="px-4 py-3">Lương tạm tính</th>
                    <th className="px-5 py-3">Cập nhật</th>
                  </tr>
                </thead>
                <tbody>
                  {payrollRows.map((r) => {
                    const draft = getDraft(r)
                    const isPT = r.employeeType === 'PT'
                    return (
                      <tr
                        key={r.id}
                        className="border-t border-slate-800/60 hover:bg-slate-800/30 transition"
                      >
                        <td className="px-5 py-4">
                          <p className="font-semibold text-white">{r.name}</p>
                          <p className="text-sm text-slate-400">
                            {r.position} · {isPT ? 'Huấn luyện viên PT' : r.employmentType}
                          </p>
                        </td>
                        <td className="px-4 py-4 text-sm text-slate-300">
                          {isPT ? 'Lương tháng + buổi dạy' : 'Số giờ × đơn giá/giờ'}
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex items-center gap-2">
                            <input
                              type="number"
                              min="0"
                              className="w-24 rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-sm font-semibold text-white"
                              value={isPT ? draft.showsTaught : draft.hoursWorked}
                              onChange={(e) =>
                                setDraft(r.id, isPT ? 'showsTaught' : 'hoursWorked', e.target.value)
                              }
                            />
                            <span className="text-sm text-slate-400">{isPT ? 'buổi' : 'giờ'}</span>
                          </div>
                        </td>
                        <td className="px-4 py-4 text-sm text-slate-300">
                          {isPT ? (
                            <>
                              <p>Cố định: {money(r.baseSalary)}</p>
                              <p>Buổi dạy: {money(r.showRate)}/buổi</p>
                            </>
                          ) : (
                            <p>{money(r.hourlyRate)} / giờ</p>
                          )}
                        </td>
                        <td className="px-4 py-4">
                          <strong className="text-base font-bold text-emerald-400">
                            {money(
                              isPT
                                ? Number(r.baseSalary || 0) +
                                    Number(draft.showsTaught || 0) * Number(r.showRate || 0)
                                : Number(draft.hoursWorked || 0) * Number(r.hourlyRate || 0),
                            )}
                          </strong>
                        </td>
                        <td className="px-5 py-4">
                          <button className={primary} onClick={() => savePayroll(r)}>
                            Lưu công
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* TAB TÀI KHOẢN STAFF */}
      {tab === 'accounts' && (
        <section className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/90 shadow-xl">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 p-5">
            <div>
              <h3 className="text-xl font-bold text-white">Tài khoản Staff & Phân quyền</h3>
              <p className="mt-1 text-sm text-slate-400">
                Quản lý đăng nhập và quyền nghiệp vụ Staff được xác thực trực tiếp tại đây
              </p>
            </div>
            <button className={primary} onClick={() => openAccount()}>
              ＋ Thêm tài khoản Staff
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="bg-slate-950/80 text-sm uppercase tracking-wide text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="px-5 py-3">Họ tên & ID</th>
                  <th className="px-4 py-3">Email / ĐT</th>
                  <th className="px-4 py-3">Quyền được cấp</th>
                  <th className="px-4 py-3">Trạng thái</th>
                  <th className="px-5 py-3">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {staffAccounts.map((x) => (
                  <tr
                    key={x.id}
                    className="border-t border-slate-800/60 hover:bg-slate-800/30 transition"
                  >
                    <td className="px-5 py-4">
                      <p className="font-semibold text-white">{x.name}</p>
                      <p className="text-sm font-mono text-slate-400">
                        {x.id} · {x.title}
                      </p>
                    </td>
                    <td className="px-4 py-4">
                      <p className="text-slate-200">{x.email}</p>
                      <p className="text-sm text-slate-400">{x.phone || '—'}</p>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex max-w-sm flex-wrap gap-1">
                        {(x.permissions || []).map((p) => (
                          <span
                            key={p}
                            className="rounded-md border border-emerald-500/20 bg-emerald-500/10 px-2 py-0.5 text-sm font-semibold text-emerald-400"
                          >
                            {PERMISSIONS.find((z) => z[0] === p)?.[1] || p}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <span
                        className={`rounded-full px-2.5 py-1 text-sm font-semibold ${
                          x.status === 'ACTIVE'
                            ? 'border border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                            : 'border border-rose-500/30 bg-rose-500/10 text-rose-400'
                        }`}
                      >
                        {x.status === 'ACTIVE' ? 'Hoạt động' : 'Đã khóa'}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex gap-2">
                        <button className={secondary} onClick={() => openAccount(x)}>
                          Sửa
                        </button>
                        <button className={secondary} onClick={() => toggleAccountStatus(x)}>
                          {x.status === 'ACTIVE' ? 'Khóa' : 'Mở khóa'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB HỘI VIÊN */}
      {tab === 'members' && (
        <section className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/90 shadow-xl">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 p-5">
            <div>
              <h3 className="text-xl font-bold text-white">Quản lý hội viên</h3>
              <p className="mt-1 text-sm text-slate-400">
                Xem danh sách và xóa tài khoản hội viên. Hội viên đã có giao dịch sẽ được ẩn
                và khóa đăng nhập, lịch sử thanh toán vẫn được giữ lại.
              </p>
            </div>
            <input
              className={`${input} max-w-xs`}
              placeholder="Tìm theo tên, email, SĐT, ID..."
              value={memberQuery}
              onChange={(e) => setMemberQuery(e.target.value)}
            />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[800px] text-left text-sm">
              <thead className="bg-slate-950/80 text-sm uppercase tracking-wide text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="px-5 py-3">Họ tên & ID</th>
                  <th className="px-4 py-3">Email / ĐT</th>
                  <th className="px-4 py-3">Ngày tham gia</th>
                  <th className="px-4 py-3">Trạng thái</th>
                  <th className="px-5 py-3">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {filteredMembers.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-5 py-10 text-center text-slate-400">
                      {members.length === 0
                        ? 'Chưa có hội viên nào.'
                        : 'Không tìm thấy hội viên phù hợp.'}
                    </td>
                  </tr>
                )}
                {filteredMembers.map((m) => (
                  <tr
                    key={m.id}
                    className="border-t border-slate-800/60 hover:bg-slate-800/30 transition"
                  >
                    <td className="px-5 py-4">
                      <p className="font-semibold text-white">{m.name}</p>
                      <p className="text-sm font-mono text-slate-400">{m.id}</p>
                    </td>
                    <td className="px-4 py-4">
                      <p className="text-slate-200">{m.email}</p>
                      <p className="text-sm text-slate-400">{m.phone || '—'}</p>
                    </td>
                    <td className="px-4 py-4 text-slate-300">{m.joinedAt || '—'}</td>
                    <td className="px-4 py-4">
                      <span
                        className={`rounded-full px-2.5 py-1 text-sm font-semibold ${
                          m.status === 'ACTIVE'
                            ? 'border border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                            : m.status === 'LOCKED'
                              ? 'border border-rose-500/30 bg-rose-500/10 text-rose-400'
                              : 'border border-amber-500/30 bg-amber-500/10 text-amber-400'
                        }`}
                      >
                        {m.status === 'ACTIVE'
                          ? 'Hoạt động'
                          : m.status === 'LOCKED'
                            ? 'Đã khóa'
                            : 'Chờ xác thực'}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <button
                        className={`${button} border border-rose-500/40 bg-rose-500/10 text-rose-500 hover:bg-rose-500/20`}
                        onClick={() => setMemberToDelete(m)}
                      >
                        Xóa
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB TÀI KHOẢN PT */}
      {tab === 'pt-accounts' && (
        <section className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/90 shadow-xl">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 p-5">
            <div>
              <h3 className="text-xl font-bold text-white">Tài khoản Huấn luyện viên (PT)</h3>
              <p className="mt-1 text-sm text-slate-400">
                Tạo trực tiếp tài khoản đăng nhập, hồ sơ chuyên môn và cơ chế lương cho PT.
              </p>
            </div>
            <button className={primary} onClick={() => openEmployee(null, 'PT')}>
              ＋ Thêm tài khoản PT
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="bg-slate-950/80 text-sm uppercase tracking-wide text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="px-5 py-3">Họ tên & Chức vụ</th>
                  <th className="px-4 py-3">Email / ĐT</th>
                  <th className="px-4 py-3">Cơ chế lương</th>
                  <th className="px-4 py-3">Trạng thái</th>
                  <th className="px-5 py-3">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {ptAccounts.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-8 text-center text-sm text-slate-400">
                      Chưa có tài khoản PT nào. Nhấn “Thêm tài khoản PT” để tạo mới.
                    </td>
                  </tr>
                ) : (
                  ptAccounts.map((x) => (
                    <tr
                      key={x.id}
                      className="border-t border-slate-800/60 hover:bg-slate-800/30 transition"
                    >
                      <td className="px-5 py-4">
                        <p className="font-semibold text-white">{x.name}</p>
                        <p className="text-sm font-mono text-slate-400">
                          {x.id} · {x.position || 'Personal Trainer'}
                        </p>
                      </td>
                      <td className="px-4 py-4">
                        <p className="text-slate-200">{x.email}</p>
                        <p className="text-sm text-slate-400">{x.phone || '—'}</p>
                      </td>
                      <td className="px-4 py-4">
                        <p className="text-sm text-slate-300">Lương cứng: {money(x.baseSalary)}</p>
                        <p className="text-sm font-semibold text-emerald-400">
                          +{money(x.showRate)} / buổi
                        </p>
                      </td>
                      <td className="px-4 py-4">
                        <span
                          className={`rounded-full px-2.5 py-1 text-sm font-semibold ${
                            x.status === 'ACTIVE'
                              ? 'border border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                              : 'border border-rose-500/30 bg-rose-500/10 text-rose-400'
                          }`}
                        >
                          {x.status === 'ACTIVE' ? 'Hoạt động' : 'Đã khóa'}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex gap-2">
                          <button className={secondary} onClick={() => openEmployee(x)}>
                            Sửa hồ sơ
                          </button>
                          <button className={secondary} onClick={() => toggleEmployeeStatus(x)}>
                            {x.status === 'ACTIVE' ? 'Khóa' : 'Mở khóa'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB GÓI MEMBERSHIP */}
      {tab === 'plans' && (
        <section className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/90 p-5 shadow-xl">
            <div>
              <h3 className="text-xl font-bold text-white">Quản trị gói Membership</h3>
              <p className="mt-1 text-sm text-slate-400">
                Thêm mới, sửa giá, quyền lợi và kích hoạt các gói tập phục vụ bán hàng.
              </p>
            </div>
            <button className={primary} onClick={() => openPlan()}>
              ＋ Thêm gói tập
            </button>
          </div>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {plans.map((p) => (
              <article
                className="rounded-xl border border-slate-800 bg-slate-950/60 p-5 flex flex-col justify-between"
                key={p.id}
              >
                <div>
                  <div className="flex justify-between items-start gap-2">
                    <h3 className="font-bold text-white text-lg">{p.name}</h3>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-sm font-semibold ${
                        p.isActive
                          ? 'border border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                          : 'border border-rose-500/30 bg-rose-500/10 text-rose-400'
                      }`}
                    >
                      {p.isActive ? 'Đang áp dụng' : 'Tạm dừng'}
                    </span>
                  </div>
                  <p className="mt-2 text-2xl font-black text-emerald-400">{money(p.price)}</p>
                  <p className="text-sm text-slate-400 mt-1">
                    ⏱ {p.durationDays} ngày · 🏋️ {p.ptSessions || 0} buổi PT
                  </p>
                  {p.benefits && p.benefits.length > 0 && (
                    <ul className="my-3 space-y-1 text-sm text-slate-300">
                      {(Array.isArray(p.benefits) ? p.benefits : [p.benefits]).map((b, idx) => (
                        <li key={idx} className="flex items-center gap-1.5">
                          <span className="text-emerald-400">✓</span> {b}
                        </li>
                      ))}
                    </ul>
                  )}
                  {p.terms && <p className="text-sm italic text-slate-500 mt-2">{p.terms}</p>}
                </div>
                <div className="flex gap-2 pt-3 border-t border-slate-800 mt-4">
                  <button className={secondary} onClick={() => openPlan(p)}>
                    Chỉnh sửa
                  </button>
                  <button className={secondary} onClick={() => togglePlanStatus(p)}>
                    {p.isActive ? 'Ngừng áp dụng' : 'Kích hoạt'}
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* MODAL GÓI MEMBERSHIP */}
      {planModal && (
        <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/75 backdrop-blur-sm p-4">
          <form
            onSubmit={savePlan}
            className="my-8 w-full max-w-xl rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-xl font-bold text-white">
                  {planForm.id ? 'Chỉnh sửa gói tập' : 'Thêm gói tập mới'}
                </h3>
                <p className="mt-1 text-sm text-slate-400">
                  Cấu hình thời hạn, giá bán và buổi PT.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPlanModal(false)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                ✕
              </button>
            </div>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-semibold text-slate-300 sm:col-span-2">
                Tên gói tập
                <input
                  required
                  className={`${input} mt-1`}
                  placeholder="Ví dụ: Gói VIP 3 Tháng"
                  value={planForm.name}
                  onChange={(e) => setPlanForm({ ...planForm, name: e.target.value })}
                />
              </label>
              <label className="text-sm font-semibold text-slate-300">
                Giá gói (VNĐ)
                <input
                  required
                  type="number"
                  min="0"
                  step="10000"
                  className={`${input} mt-1`}
                  value={planForm.price}
                  onChange={(e) => setPlanForm({ ...planForm, price: e.target.value })}
                />
              </label>
              <label className="text-sm font-semibold text-slate-300">
                Thời hạn (ngày)
                <input
                  required
                  type="number"
                  min="1"
                  className={`${input} mt-1`}
                  value={planForm.durationDays}
                  onChange={(e) => setPlanForm({ ...planForm, durationDays: e.target.value })}
                />
              </label>
              <label className="text-sm font-semibold text-slate-300 sm:col-span-2">
                Số buổi PT đi kèm
                <input
                  type="number"
                  min="0"
                  className={`${input} mt-1`}
                  value={planForm.ptSessions || 0}
                  onChange={(e) => setPlanForm({ ...planForm, ptSessions: e.target.value })}
                />
              </label>
              <label className="text-sm font-semibold text-slate-300 sm:col-span-2">
                Quyền lợi (phân cách bằng dấu phẩy)
                <textarea
                  rows={2}
                  className={`${input} mt-1`}
                  placeholder="Xông hơi miễn phí, Khăn tập riêng, Tủ khóa VIP"
                  value={planForm.benefits}
                  onChange={(e) => setPlanForm({ ...planForm, benefits: e.target.value })}
                />
              </label>
              <label className="text-sm font-semibold text-slate-300 sm:col-span-2">
                Điều khoản ghi chú
                <input
                  className={`${input} mt-1`}
                  value={planForm.terms}
                  onChange={(e) => setPlanForm({ ...planForm, terms: e.target.value })}
                />
              </label>
            </div>
            <div className="mt-6 flex justify-end gap-2 border-t border-slate-800 pt-4">
              <button type="button" className={secondary} onClick={() => setPlanModal(false)}>
                Hủy
              </button>
              <button className={primary}>Lưu gói tập</button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL NHÂN VIÊN / TẠO TÀI KHOẢN PT */}
      {employeeModal && (
        <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/75 backdrop-blur-sm p-4">
          <form
            onSubmit={saveEmployeeForm}
            className="my-8 w-full max-w-xl rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-xl font-bold text-white">
                  {employeeForm.id
                    ? 'Chỉnh sửa hồ sơ nhân sự'
                    : employeeForm.employeeType === 'PT'
                      ? 'Tạo tài khoản Huấn luyện viên (PT)'
                      : 'Thêm nhân viên mới'}
                </h3>
                <p className="mt-1 text-sm text-slate-400">
                  Cập nhật thông tin hợp đồng và mức lương / đơn giá làm việc.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEmployeeModal(false)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                ✕
              </button>
            </div>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-semibold text-slate-300 sm:col-span-2">
                Họ và tên
                <input
                  required
                  className={`${input} mt-1`}
                  value={employeeForm.name}
                  onChange={(e) => setEmployeeForm({ ...employeeForm, name: e.target.value })}
                />
              </label>
              <label className="text-sm font-semibold text-slate-300">
                Email
                <input
                  required
                  type="email"
                  className={`${input} mt-1`}
                  value={employeeForm.email}
                  onChange={(e) => setEmployeeForm({ ...employeeForm, email: e.target.value })}
                />
              </label>
              <label className="text-sm font-semibold text-slate-300">
                Số điện thoại
                <input
                  required={!employeeForm.id && employeeForm.employeeType === 'PT'}
                  className={`${input} mt-1`}
                  value={employeeForm.phone || ''}
                  onChange={(e) => setEmployeeForm({ ...employeeForm, phone: e.target.value })}
                />
              </label>
              <label className="text-sm font-semibold text-slate-300">
                Nhóm nhân sự
                <select
                  className={`${input} mt-1`}
                  value={employeeForm.employeeType === 'PT' ? 'PT' : employeeForm.employmentType}
                  onChange={(e) =>
                    setEmployeeForm({
                      ...employeeForm,
                      employeeType: e.target.value === 'PT' ? 'PT' : 'STAFF',
                      employmentType: e.target.value === 'PT' ? 'TRAINER' : e.target.value,
                      position: e.target.value === 'PT' ? 'Personal Trainer' : 'Nhân viên vận hành',
                    })
                  }
                >
                  <option value="FULL_TIME">Nhân viên vận hành – Full-time</option>
                  <option value="PART_TIME">Nhân viên vận hành – Part-time</option>
                  <option value="PT">Huấn luyện viên – Personal Trainer</option>
                </select>
              </label>
              <label className="text-sm font-semibold text-slate-300">
                Vị trí / Chức vụ
                <input
                  className={`${input} mt-1`}
                  value={employeeForm.position || ''}
                  onChange={(e) => setEmployeeForm({ ...employeeForm, position: e.target.value })}
                />
              </label>
              {!employeeForm.id && employeeForm.employeeType === 'PT' && (
                <label className="text-sm font-semibold text-slate-300 sm:col-span-2">
                  Mật khẩu đăng nhập ban đầu (tối thiểu 8 ký tự)
                  <input
                    required
                    type="password"
                    minLength={8}
                    className={`${input} mt-1`}
                    placeholder="Nhập mật khẩu cho HLV đăng nhập..."
                    value={employeeForm.password || ''}
                    onChange={(e) => setEmployeeForm({ ...employeeForm, password: e.target.value })}
                  />
                </label>
              )}
            </div>
            {employeeForm.employeeType === 'PT' ? (
              <div className="mt-5 space-y-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4">
                <h4 className="font-bold text-emerald-400">
                  Thông tin chuyên môn & Cơ chế lương PT
                </h4>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="text-sm font-semibold text-slate-300 sm:col-span-2">
                    Chuyên môn / Bộ môn huấn luyện (ngăn cách bởi dấu phẩy)
                    <input
                      className={`${input} mt-1`}
                      placeholder="Gym, Tăng cơ, Giảm mỡ, Phục hồi..."
                      value={employeeForm.specialties || ''}
                      onChange={(e) =>
                        setEmployeeForm({ ...employeeForm, specialties: e.target.value })
                      }
                    />
                  </label>
                  <label className="text-sm font-semibold text-slate-300">
                    Giá dịch vụ / buổi tập cho hội viên (VND)
                    <input
                      type="number"
                      step="10000"
                      className={`${input} mt-1`}
                      value={employeeForm.price || 250000}
                      onChange={(e) =>
                        setEmployeeForm({ ...employeeForm, price: Number(e.target.value) })
                      }
                    />
                  </label>
                  <label className="text-sm font-semibold text-slate-300">
                    Số năm kinh nghiệm
                    <input
                      type="number"
                      min="0"
                      className={`${input} mt-1`}
                      value={employeeForm.experienceYears || 2}
                      onChange={(e) =>
                        setEmployeeForm({
                          ...employeeForm,
                          experienceYears: Number(e.target.value),
                        })
                      }
                    />
                  </label>
                  <label className="text-sm font-semibold text-slate-300">
                    Lương cơ bản / tháng
                    <input
                      type="number"
                      step="100000"
                      className={`${input} mt-1`}
                      value={employeeForm.baseSalary}
                      onChange={(e) =>
                        setEmployeeForm({ ...employeeForm, baseSalary: Number(e.target.value) })
                      }
                    />
                  </label>
                  <label className="text-sm font-semibold text-slate-300">
                    Đơn giá / buổi dạy thực tế
                    <input
                      type="number"
                      step="10000"
                      className={`${input} mt-1`}
                      value={employeeForm.showRate}
                      onChange={(e) =>
                        setEmployeeForm({ ...employeeForm, showRate: Number(e.target.value) })
                      }
                    />
                  </label>
                </div>
              </div>
            ) : (
              <div className="mt-5 space-y-3 rounded-xl border border-sky-500/30 bg-sky-500/10 p-4">
                <h4 className="font-bold text-sky-400">Cơ chế lương nhân viên vận hành</h4>
                <label className="block text-sm font-semibold text-slate-300">
                  Đơn giá theo giờ
                  <input
                    type="number"
                    step="5000"
                    className={`${input} mt-1`}
                    value={employeeForm.hourlyRate}
                    onChange={(e) =>
                      setEmployeeForm({ ...employeeForm, hourlyRate: Number(e.target.value) })
                    }
                  />
                </label>
              </div>
            )}
            <div className="mt-6 flex justify-end gap-2 border-t border-slate-800 pt-4">
              <button type="button" className={secondary} onClick={() => setEmployeeModal(false)}>
                Hủy
              </button>
              <button className={primary}>Lưu hồ sơ</button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL TÀI KHOẢN STAFF */}
      {accountModal && (
        <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/75 backdrop-blur-sm p-4">
          <form
            onSubmit={saveAccount}
            className="my-8 w-full max-w-xl rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-xl font-bold text-white">
                  {accountForm.id ? 'Cập nhật tài khoản Staff' : 'Tạo tài khoản Staff'}
                </h3>
                <p className="mt-1 text-sm text-slate-400">
                  {accountForm.id
                    ? 'Sửa họ tên, chức danh, email, số điện thoại và quyền nghiệp vụ.'
                    : 'Cấp quyền truy cập các phân hệ nghiệp vụ.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAccountModal(false)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                ✕
              </button>
            </div>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-semibold text-slate-300">
                Họ và tên
                <input
                  required
                  className={`${input} mt-1`}
                  value={accountForm.name}
                  onChange={(e) => setAccountForm({ ...accountForm, name: e.target.value })}
                />
              </label>
              <label className="text-sm font-semibold text-slate-300">
                Chức danh
                <input
                  required
                  className={`${input} mt-1`}
                  placeholder="Ví dụ: Nhân viên vận hành"
                  value={accountForm.title || ''}
                  onChange={(e) => setAccountForm({ ...accountForm, title: e.target.value })}
                />
              </label>
              <label className="text-sm font-semibold text-slate-300">
                Email
                <input
                  required
                  type="email"
                  className={`${input} mt-1`}
                  value={accountForm.email}
                  onChange={(e) => setAccountForm({ ...accountForm, email: e.target.value })}
                />
              </label>
              <label className="text-sm font-semibold text-slate-300">
                Số điện thoại
                <input
                  required={Boolean(accountForm.id)}
                  maxLength={20}
                  className={`${input} mt-1`}
                  value={accountForm.phone || ''}
                  onChange={(e) => setAccountForm({ ...accountForm, phone: e.target.value })}
                />
              </label>
              {!accountForm.id && (
                <label className="text-sm font-semibold text-slate-300 sm:col-span-2">
                  Mật khẩu ban đầu (tối thiểu 8 ký tự)
                  <input
                    required
                    type="password"
                    minLength={8}
                    className={`${input} mt-1`}
                    placeholder="Nhập mật khẩu cho nhân viên..."
                    value={accountForm.password || ''}
                    onChange={(e) => setAccountForm({ ...accountForm, password: e.target.value })}
                  />
                </label>
              )}
            </div>
            <div className="mt-5">
              <h4 className="text-sm font-bold text-white">Quyền nghiệp vụ</h4>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {PERMISSIONS.map(([key, label]) => (
                  <label
                    key={key}
                    className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-800 bg-slate-950/60 p-3 text-sm text-slate-300 hover:border-slate-700"
                  >
                    <input
                      type="checkbox"
                      checked={accountForm.permissions.includes(key)}
                      onChange={() => togglePermission(key)}
                      className="h-4 w-4 accent-emerald-500"
                    />
                    {label}
                  </label>
                ))}
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-2 border-t border-slate-800 pt-4">
              <button type="button" className={secondary} onClick={() => setAccountModal(false)}>
                Hủy
              </button>
              <button className={primary}>Lưu tài khoản</button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL XÁC NHẬN XÓA HỘI VIÊN */}
      {memberToDelete && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/75 backdrop-blur-sm p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-member-title"
            className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl"
          >
            <h3 id="delete-member-title" className="text-xl font-bold text-white">
              Xóa hội viên?
            </h3>
            <p className="mt-2 text-sm text-slate-400">
              Bạn sắp xóa tài khoản{' '}
              <span className="font-semibold text-white">{memberToDelete.name}</span> (
              {memberToDelete.email}). Hội viên sẽ không thể đăng nhập nữa. Gói tập đang hoạt động
              và các lịch PT chưa diễn ra sẽ bị hủy. Thao tác này không thể hoàn tác.
            </p>
            <div className="mt-6 flex justify-end gap-2 border-t border-slate-800 pt-4">
              <button
                type="button"
                className={secondary}
                disabled={deletingMember}
                onClick={() => setMemberToDelete(null)}
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={deletingMember}
                onClick={confirmDeleteMember}
                className={`${button} bg-rose-600 text-white hover:bg-rose-500 disabled:opacity-50`}
              >
                {deletingMember ? 'Đang xóa...' : 'Xóa hội viên'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* THÔNG BÁO TOAST */}
      {notice && (
        <div
          role="status"
          className="fixed right-5 top-5 z-[70] max-w-sm rounded-xl border border-emerald-500/40 bg-slate-900 px-4 py-3 text-sm font-semibold text-emerald-400 shadow-2xl backdrop-blur-md"
        >
          {notice}
        </div>
      )}
    </div>
  )
}
