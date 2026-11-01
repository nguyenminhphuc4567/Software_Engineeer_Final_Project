import AvatarPicker from '../../components/AvatarPicker'
import { useAppData } from '../../context/AppDataContext'
import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'


export default function RegisterPage() {
  const navigate = useNavigate()
  const [formData, setFormData] = useState({
    fullName: '',
    phone: '',
    email: '',
    password: '',
  })
  const [errors, setErrors] = useState({})
  const [showOtpModal, setShowOtpModal] = useState(false)
  const [otp, setOtp] = useState('')
  const [otpError, setOtpError] = useState('')
  const { setProfileAvatar } = useAppData()
  const [avatar, setAvatar] = useState('') // '' nghĩa là dùng ảnh mặc định

  // FR-01: Kiểm tra mật khẩu (>= 8 ký tự, 1 số, 1 chữ hoa)
  const isMinLength = formData.password.length >= 8
  const hasNumber = /\d/.test(formData.password)
  const hasUpper = /[A-Z]/.test(formData.password)
  const isPasswordValid = isMinLength && hasNumber && hasUpper

  const validate = () => {
    const errs = {}
    if (!formData.fullName.trim()) errs.fullName = 'Họ tên không được để trống'
    if (!formData.phone.trim() || !/^\d{10,11}$/.test(formData.phone)) {
      errs.phone = 'Số điện thoại gồm 10–11 chữ số'
    }
    if (!formData.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      errs.email = 'Định dạng email chưa hợp lệ'
    }
    if (!isPasswordValid) errs.password = 'Mật khẩu chưa đáp ứng tiêu chuẩn an toàn (FR-01)'
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  const handleRegister = (e) => {
    e.preventDefault()
    if (!validate()) return
    setShowOtpModal(true)
  }

  const handleVerifyOtp = (e) => {
    e.preventDefault()
    if (otp === '123456' || otp.length === 6) {
      setProfileAvatar('MEMBER', avatar) // avatar rỗng thì tài khoản dùng ảnh mặc định
      alert('Đăng ký tài khoản thành công! Bạn có thể đăng nhập ngay.')
      navigate('/login')
    } else {
      setOtpError('Mã OTP không đúng. Nhập mã mẫu: 123456')
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-2xl relative">
        <div className="text-center mb-6">
          <h1 className="text-2xl font-black text-white">Tạo tài khoản Hội viên</h1>
          <p className="text-xs text-slate-400 mt-1">
            Đăng ký để mua gói tập và bắt đầu lịch trình luyện tập cùng HLV
          </p>
        </div>

        <form onSubmit={handleRegister} className="space-y-3.5">
          <AvatarPicker value={avatar} onChange={setAvatar} />
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Họ và tên <span className="text-rose-400">*</span>
            </label>
            <input
              type="text"
              placeholder="Nguyễn Văn A"
              value={formData.fullName}
              onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500"
            />
            {errors.fullName && <p className="text-[11px] text-rose-400 mt-1">⚠️ {errors.fullName}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Số điện thoại <span className="text-rose-400">*</span>
            </label>
            <input
              type="tel"
              placeholder="0901234567"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500"
            />
            {errors.phone && <p className="text-[11px] text-rose-400 mt-1">⚠️ {errors.phone}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Email xác thực <span className="text-rose-400">*</span>
            </label>
            <input
              type="email"
              placeholder="member@example.com"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500"
            />
            {errors.email && <p className="text-[11px] text-rose-400 mt-1">⚠️ {errors.email}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Mật khẩu đăng nhập <span className="text-rose-400">*</span>
            </label>
            <input
              type="password"
              placeholder="Mật khẩu tối thiểu 8 ký tự"
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500"
            />

            {/* Checklist bảo mật mật khẩu FR-01 */}
            <div className="grid grid-cols-3 gap-1.5 mt-2 text-[10px]">
              <div className={`p-1.5 rounded-lg border text-center font-medium ${isMinLength ? 'bg-emerald-950/50 border-emerald-800 text-emerald-400' : 'bg-slate-950 border-slate-800 text-slate-500'}`}>
                {isMinLength ? '✓' : '•'} ≥ 8 ký tự
              </div>
              <div className={`p-1.5 rounded-lg border text-center font-medium ${hasNumber ? 'bg-emerald-950/50 border-emerald-800 text-emerald-400' : 'bg-slate-950 border-slate-800 text-slate-500'}`}>
                {hasNumber ? '✓' : '•'} Ít nhất 1 số
              </div>
              <div className={`p-1.5 rounded-lg border text-center font-medium ${hasUpper ? 'bg-emerald-950/50 border-emerald-800 text-emerald-400' : 'bg-slate-950 border-slate-800 text-slate-500'}`}>
                {hasUpper ? '✓' : '•'} 1 chữ hoa
              </div>
            </div>
            {errors.password && <p className="text-[11px] text-rose-400 mt-1">⚠️ {errors.password}</p>}
          </div>

          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs shadow-lg shadow-emerald-500/20 transition mt-2"
          >
            Tiếp tục: Nhận mã OTP →
          </button>
        </form>

        <p className="text-center text-xs text-slate-500 mt-6">
          Đã có tài khoản?{' '}
          <Link to="/login" className="text-emerald-400 hover:text-emerald-300 font-semibold">
            Đăng nhập
          </Link>
        </p>

        {/* Modal OTP FR-01 */}
        {showOtpModal && (
          <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 max-w-sm w-full text-center shadow-2xl">
              <h3 className="text-base font-bold text-white">Xác thực OTP qua Email</h3>
              <p className="text-xs text-slate-400 mt-1 mb-4">
                Hệ thống đã gửi mã đến <strong>{formData.email}</strong>. Vui lòng nhập 6 chữ số:
              </p>

              <input
                type="text"
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                placeholder="123456"
                className="w-full text-center tracking-[8px] text-lg font-mono font-bold py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-emerald-400 focus:outline-none focus:border-emerald-500 mb-2"
              />

              {otpError && <p className="text-[11px] text-rose-400 mb-3">⚠️ {otpError}</p>}

              <div className="flex gap-2.5 mt-4">
                <button
                  type="button"
                  onClick={() => setShowOtpModal(false)}
                  className="flex-1 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold hover:bg-slate-700"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  onClick={handleVerifyOtp}
                  className="flex-1 py-2 rounded-xl bg-emerald-500 text-slate-950 text-xs font-bold hover:bg-emerald-400"
                >
                  Xác nhận ✓
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
