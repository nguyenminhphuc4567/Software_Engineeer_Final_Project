import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'

export default function LoginPage() {
  const [identifier, setIdentifier] = useState('member@test.com')
  const [password, setPassword] = useState('Abc12345')
  const [rememberMe, setRememberMe] = useState(true)
  const [error, setError] = useState('')
  const [toastSuccess, setToastSuccess] = useState('')
  const navigate = useNavigate()

  // Tài khoản test nhanh phục vụ chấm đồ án / demo SRS
  const handleQuickLogin = (role) => {
    if (role === 'MEMBER') {
      setIdentifier('member@test.com')
      setPassword('Abc12345')
    } else if (role === 'PT') {
      setIdentifier('pt.nguyen@test.com')
      setPassword('Abc12345')
    } else if (role === 'STAFF') {
      setIdentifier('admin@fithub.vn')
      setPassword('Admin12345')
    }
    setError('')
  }

  const handleSubmit = (e) => {
    e.preventDefault()

    if (!identifier.trim() || !password.trim()) {
      setError('Vui lòng nhập đầy đủ Email/SĐT và mật khẩu')
      return
    }

    // Mô phỏng kiểm tra đăng nhập & token 7 ngày (FR-02, NFR-14)
    if (password.length >= 6) {
      setError('')
      // Dữ liệu giả: đoán role từ email. Khi có backend, role sẽ do server trả về
      const id = identifier.trim().toLowerCase()
      const role = id.startsWith('pt.') ? 'PT' : id.startsWith('admin@') ? 'STAFF' : 'MEMBER'
      localStorage.setItem('token', 'fake-jwt-token-7-days')
      localStorage.setItem('role', role)
      if (rememberMe) {
        localStorage.setItem('remember', 'true')
      }
      setToastSuccess('Đăng nhập thành công! Đang chuyển hướng...')
      setTimeout(() => navigate(role === 'PT' ? '/pt/dashboard' : '/member-dashboard'), 600)
    } else {
      setError('Email/SĐT hoặc mật khẩu không chính xác')
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-2xl relative overflow-hidden">
        {/* Glow effect */}
        <div className="absolute -top-16 -right-16 w-40 h-40 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none"></div>

        {/* Brand */}
        <div className="text-center mb-6">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center text-slate-950 font-black text-2xl mx-auto shadow-lg shadow-emerald-500/20 mb-3">
            ⚡
          </div>
          <h1 className="text-2xl font-black text-white tracking-tight">FitHub Center</h1>
          <p className="text-xs text-slate-400 mt-1">Hệ thống Quản lý Hội viên & Đặt lịch Huấn luyện viên</p>
        </div>

        {/* Nút đăng nhập nhanh cho các Role (Demo SRS) */}
        <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-2.5 mb-5 text-center">
          <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider block mb-1.5">
            Điền nhanh tài khoản mẫu (Demo Roles):
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => handleQuickLogin('MEMBER')}
              className="flex-1 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-medium text-slate-300 transition"
            >
              Hội viên
            </button>
            <button
              type="button"
              onClick={() => handleQuickLogin('PT')}
              className="flex-1 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-medium text-slate-300 transition"
            >
              HLV (PT)
            </button>
            <button
              type="button"
              onClick={() => handleQuickLogin('STAFF')}
              className="flex-1 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-medium text-slate-300 transition"
            >
              Quản trị
            </button>
          </div>
        </div>

        {/* Thông báo lỗi / Thành công (NFR-03) */}
        {error && (
          <div className="mb-4 p-3 rounded-xl bg-rose-950/80 border border-rose-800/80 text-rose-300 text-xs font-medium">
            ⚠️ {error}
          </div>
        )}
        {toastSuccess && (
          <div className="mb-4 p-3 rounded-xl bg-emerald-950/80 border border-emerald-800/80 text-emerald-300 text-xs font-medium">
            ✓ {toastSuccess}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Email hoặc Số điện thoại <span className="text-rose-400">*</span>
            </label>
            <input
              type="text"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="member@test.com hoặc 0901234567"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500 transition"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Mật khẩu <span className="text-rose-400">*</span>
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Nhập mật khẩu"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500 transition"
            />
          </div>

          <div className="flex items-center justify-between text-xs pt-1">
            <label className="flex items-center gap-2 cursor-pointer text-slate-400 select-none">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="rounded bg-slate-950 border-slate-700 text-emerald-500 focus:ring-0"
              />
              Ghi nhớ đăng nhập (7 ngày - FR-02)
            </label>
            <a
              href="#forgot"
              onClick={(e) => {
                e.preventDefault()
                alert('Liên kết đặt lại mật khẩu đã được gửi về email của bạn!')
              }}
              className="text-emerald-400 hover:text-emerald-300 font-medium"
            >
              Quên mật khẩu?
            </a>
          </div>

          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs shadow-lg shadow-emerald-500/20 transition mt-2"
          >
            Đăng nhập ngay
          </button>
        </form>

        <p className="text-center text-xs text-slate-500 mt-6">
          Chưa có tài khoản hội viên?{' '}
          <Link to="/register" className="text-emerald-400 hover:text-emerald-300 font-semibold">
            Đăng ký mới
          </Link>
        </p>
      </div>
    </div>
  )
}
