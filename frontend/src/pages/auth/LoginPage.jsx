import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { mockPTs } from '../../data/mockPTs'
import { useAppData } from '../../context/AppDataContext'

// Tài khoản mẫu để demo (chỉ dùng khi chưa có backend)
const DEMO_ACCOUNTS = {
  MEMBER: { label: 'Hội viên', identifier: 'member@test.com', password: 'Abc12345' },
  PT: { label: 'HLV (PT)', identifier: 'pt.nguyen@test.com', password: 'Abc12345' },
  STAFF: { label: 'Nhân viên', identifier: 'staff@fithub.vn', password: 'Staff12345' },
  ADMIN: { label: 'Admin', identifier: 'admin@fithub.vn', password: 'Admin12345' },
}

/* ---------- Các thẻ mô phỏng giao diện app, chạy trôi bên phải ---------- */
const cardBase = 'rounded-2xl border border-white/10 bg-white/[0.06] p-4 backdrop-blur-sm'

function BookingCard({ pt, time, day, status, tone }) {
  const tones = {
    green: 'bg-emerald-500/20 text-emerald-300',
    amber: 'bg-amber-500/20 text-amber-300',
  }
  return (
    <div className={cardBase}>
      <div className="flex items-center gap-3">
        <img src={pt.avatar} alt="" className="h-11 w-11 rounded-xl object-cover" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-white">HLV {pt.name}</p>
          <p className="text-xs text-slate-400">{day} · {time}</p>
        </div>
      </div>
      <span className={`mt-3 inline-block rounded-full px-3 py-1 text-xs font-semibold ${tones[tone]}`}>
        {status}
      </span>
    </div>
  )
}

function MembershipCard() {
  return (
    <div className={`${cardBase} bg-gradient-to-br from-emerald-500/20 to-white/[0.04]`}>
      <p className="text-xs uppercase tracking-wider text-emerald-300">Gói đang dùng</p>
      <p className="mt-1 text-lg font-bold text-white">Gói Tiêu Chuẩn (Pro)</p>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10">
        <div className="h-full w-4/5 rounded-full bg-emerald-400" />
      </div>
      <p className="mt-2 text-xs text-slate-300">Còn <strong className="text-white">8</strong> / 10 buổi PT</p>
    </div>
  )
}

function ScheduleCard() {
  const cells = ['g', 'g', 'r', 'g', 'y', 'g', 'r', 'g', 'g', 'g', 'y', 'r']
  const color = { g: 'bg-emerald-400/70', y: 'bg-amber-400/80', r: 'bg-rose-400/60' }
  return (
    <div className={cardBase}>
      <p className="text-sm font-semibold text-white">Lịch trống của HLV</p>
      <div className="mt-3 grid grid-cols-6 gap-1.5">
        {cells.map((c, i) => (
          <div key={i} className={`h-6 rounded-md ${color[c]}`} />
        ))}
      </div>
      <p className="mt-2 text-xs text-slate-400">Xanh: trống · Vàng: của bạn · Đỏ: bận</p>
    </div>
  )
}

function RatingCard() {
  return (
    <div className={`${cardBase} text-center`}>
      <p className="text-3xl font-black text-white">4.9 <span className="text-amber-400">★</span></p>
      <p className="mt-1 text-xs text-slate-400">Điểm đánh giá trung bình của HLV</p>
    </div>
  )
}

function PTCard({ pt }) {
  return (
    <div className={cardBase}>
      <img src={pt.avatar} alt="" className="h-28 w-full rounded-xl object-cover" />
      <p className="mt-3 text-sm font-semibold text-white">{pt.name}</p>
      <p className="text-xs text-slate-400">Kinh nghiệm {pt.experience} năm</p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {pt.specialties.slice(0, 2).map((s) => (
          <span key={s} className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-xs font-medium text-emerald-300">
            {s}
          </span>
        ))}
      </div>
    </div>
  )
}

function StepsCard() {
  const steps = ['Chọn HLV', 'Chọn giờ', 'Xác nhận']
  return (
    <div className={cardBase}>
      <p className="mb-3 text-sm font-semibold text-white">Đặt lịch trong 3 bước</p>
      <div className="space-y-2">
        {steps.map((s, i) => (
          <div key={s} className="flex items-center gap-3 text-sm text-slate-200">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500 text-xs font-bold text-slate-950">
              {i + 1}
            </span>
            {s}
          </div>
        ))}
      </div>
    </div>
  )
}

// Hai cột nội dung. Mỗi cột render 2 lần để vòng lặp liền mạch
const [pt1, pt2, pt3] = mockPTs
const COLUMN_A = [
  <BookingCard key="a1" pt={pt1} day="Ngày mai" time="09:00 - 09:30" status="Đã xác nhận" tone="green" />,
  <ScheduleCard key="a2" />,
  <PTCard key="a3" pt={pt2} />,
  <RatingCard key="a4" />,
]
const COLUMN_B = [
  <MembershipCard key="b1" />,
  <PTCard key="b2" pt={pt3} />,
  <BookingCard key="b3" pt={pt2} day="Thứ Sáu" time="14:00 - 14:30" status="Chờ HLV xác nhận" tone="amber" />,
  <StepsCard key="b4" />,
]

function MarqueeColumn({ items, reverse }) {
  return (
    <div className="marquee-mask h-full" aria-hidden="true">
      <div className={`marquee-track ${reverse ? 'reverse' : ''}`}>
        {[0, 1].map((copy) => (
          <div key={copy} className="flex flex-col gap-4 pb-4">
            {items}
          </div>
        ))}
      </div>
    </div>
  )
}

/* ------------------------------ Trang đăng nhập ------------------------------ */
export default function LoginPage() {
  const [identifier, setIdentifier] = useState(DEMO_ACCOUNTS.MEMBER.identifier)
  const [password, setPassword] = useState(DEMO_ACCOUNTS.MEMBER.password)
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()
  const { staffAccounts } = useAppData()

  const fillDemo = (key) => {
    setIdentifier(DEMO_ACCOUNTS[key].identifier)
    setPassword(DEMO_ACCOUNTS[key].password)
    setError('')
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (loading) return

    if (!identifier.trim() || !password.trim()) {
      setError('Vui lòng nhập đầy đủ Email/SĐT và mật khẩu')
      return
    }
    // Giả lập kiểm tra đăng nhập. Khi có backend sẽ gọi API /auth/login (FR-02)
    if (password.length < 6) {
      setError('Email/SĐT hoặc mật khẩu không chính xác')
      return
    }

    // Đăng nhập demo theo Actor. Backend thực tế phải xác thực bằng API.
    const id = identifier.trim().toLowerCase()
    let role = 'MEMBER'
    if (id === 'admin@fithub.vn') {
      if (password !== 'Admin12345') { setError('Email hoặc mật khẩu Admin không chính xác.'); return }
      role = 'ADMIN'
      localStorage.removeItem('staffId')
    } else if (id.startsWith('pt.')) {
      role = 'PT'
      localStorage.removeItem('staffId')
    } else if (staffAccounts.some((x) => x.email.toLowerCase() === id) || id.endsWith('@fithub.vn')) {
      const account = staffAccounts.find((x) => x.email.toLowerCase() === id)
      if (!account || account.status !== 'ACTIVE' || password !== 'Staff12345') {
        setError('Tài khoản Staff không tồn tại, đã bị khóa hoặc mật khẩu không chính xác.')
        return
      }
      role = 'STAFF'
      localStorage.setItem('staffId', account.id)
    } else {
      localStorage.removeItem('staffId')
    }

    setError('')
    setLoading(true)
    localStorage.setItem('token', 'fake-jwt-token-7-days')
    localStorage.setItem('role', role)
    if (rememberMe) localStorage.setItem('remember', 'true')
    else localStorage.removeItem('remember')

    setSuccess('Đăng nhập thành công! Đang chuyển hướng...')
    setTimeout(() => navigate(role === 'PT' ? '/pt/bookings' : role === 'STAFF' ? '/staff' : role === 'ADMIN' ? '/admin' : '/plans'), 600)
  }

  const inputCls =
    'w-full rounded-2xl border border-white/10 bg-black/40 px-4 py-3 text-sm text-white placeholder-slate-500 outline-none transition focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/30'

  return (
    <div className="relative min-h-screen overflow-hidden bg-[var(--slate-950)] text-white">
      {/* Ánh sáng nền */}
      <div className="pointer-events-none absolute -left-40 top-20 h-96 w-96 rounded-full bg-emerald-500/15 blur-[120px]" />
      <div className="pointer-events-none absolute -right-32 bottom-0 h-96 w-96 rounded-full bg-teal-400/10 blur-[120px]" />

      {/* Thanh điều hướng dạng viên thuốc */}
      <header className="absolute inset-x-0 top-4 z-20 px-4">
        <div className="mx-auto flex max-w-6xl items-center justify-between rounded-2xl border border-white/10 bg-white/5 px-5 py-3 backdrop-blur-md">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-300 text-base text-slate-950">
              ⚡
            </span>
            <span className="text-base font-bold tracking-tight">FitHub Center</span>
          </div>
          <Link
            to="/register"
            className="rounded-full bg-white px-5 py-2 text-sm font-semibold text-black transition hover:bg-slate-200"
          >
            Đăng ký
          </Link>
        </div>
      </header>

      <main className="relative z-10 mx-auto grid min-h-screen max-w-6xl items-center gap-10 px-4 pb-10 pt-28 lg:grid-cols-2">
        {/* Cột trái: tiêu đề + form */}
        <section>
          <span className="inline-block rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-xs font-medium text-emerald-300">
            Quản lý hội viên và đặt lịch huấn luyện viên
          </span>
          <h1 className="mt-5 text-4xl font-semibold leading-[1.1] tracking-tight sm:text-5xl lg:text-6xl">
            Tập luyện cùng HLV,
            <br />
            <span className="bg-gradient-to-r from-emerald-300 to-teal-200 bg-clip-text text-transparent">
              đặt lịch trong 3 bước.
            </span>
          </h1>
          <p className="mt-4 max-w-md text-base text-slate-400">
            Chọn gói tập, tìm huấn luyện viên phù hợp và theo dõi lịch tập của bạn ngay trên một nền tảng.
          </p>

          <form
            onSubmit={handleSubmit}
            noValidate
            className="mt-8 max-w-md rounded-3xl border border-white/10 bg-white/[0.04] p-6 backdrop-blur-md"
          >
            {/* Điền nhanh tài khoản demo */}
            <div className="mb-5 flex flex-wrap items-center gap-2">
              <span className="text-xs text-slate-400">Tài khoản mẫu:</span>
              {Object.entries(DEMO_ACCOUNTS).map(([key, acc]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => fillDemo(key)}
                  className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-medium text-slate-200 transition hover:bg-white/10"
                >
                  {acc.label}
                </button>
              ))}
            </div>

            {error && (
              <div role="alert" className="mb-4 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-300">
                ⚠️ {error}
              </div>
            )}
            {success && (
              <div role="status" className="mb-4 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-300">
                ✓ {success}
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label htmlFor="identifier" className="mb-1.5 block text-sm font-medium text-slate-200">
                  Email hoặc số điện thoại <span className="text-rose-400">*</span>
                </label>
                <input
                  id="identifier"
                  type="text"
                  autoComplete="username"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="member@test.com hoặc 0901234567"
                  className={inputCls}
                />
              </div>

              <div>
                <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-slate-200">
                  Mật khẩu <span className="text-rose-400">*</span>
                </label>
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Nhập mật khẩu"
                    className={`${inputCls} pr-20`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg px-2 py-1 text-xs font-medium text-slate-400 hover:text-white"
                    aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  >
                    {showPassword ? 'Ẩn' : 'Hiện'}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-sm">
                <label className="flex cursor-pointer select-none items-center gap-2 text-slate-300">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    style={{ width: 'auto' }}
                    className="h-4 w-4 accent-emerald-500"
                  />
                  Ghi nhớ 7 ngày
                </label>
                <button
                  type="button"
                  onClick={() => alert('Liên kết đặt lại mật khẩu đã được gửi về email của bạn!')}
                  className="font-medium text-emerald-300 hover:text-emerald-200"
                >
                  Quên mật khẩu?
                </button>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-full bg-white py-3 text-sm font-semibold text-black transition hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? 'Đang đăng nhập...' : 'Đăng nhập'}
              </button>
            </div>

            <p className="mt-5 text-center text-sm text-slate-400">
              Chưa có tài khoản?{' '}
              <Link to="/register" className="font-semibold text-emerald-300 hover:text-emerald-200">
                Đăng ký hội viên
              </Link>
            </p>
          </form>
        </section>

        {/* Cột phải: hai cột thẻ trôi ngược chiều (chỉ hiện trên màn hình lớn) */}
        <section className="hidden h-[640px] grid-cols-2 gap-4 rounded-[2rem] border border-white/10 bg-white/[0.02] p-4 lg:grid">
          <MarqueeColumn items={COLUMN_A} />
          <MarqueeColumn items={COLUMN_B} reverse />
        </section>
      </main>
    </div>
  )
}