import AvatarPicker from '../../components/AvatarPicker'
import { useAppData } from '../../context/AppDataContext'
import { useAuth } from '../../context/AuthContext'
import { useEffect, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'

const inputCls = 'w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500'

export default function RegisterPage() {
  const navigate = useNavigate()
  const { register, verifyRegistrationOtp } = useAuth()
  const { setProfileAvatar } = useAppData()
  const [formData, setFormData] = useState({ fullName: '', phone: '', email: '', password: '' })
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [notice, setNotice] = useState('')
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)
  const [stage, setStage] = useState('details')
  const [otp, setOtp] = useState('')
  const [resendIn, setResendIn] = useState(0)
  const [avatar, setAvatar] = useState('') // '' nghĩa là dùng ảnh mặc định

  useEffect(() => {
    if (resendIn <= 0) return undefined
    const timer = setTimeout(() => setResendIn((value) => Math.max(0, value - 1)), 1000)
    return () => clearTimeout(timer)
  }, [resendIn])

  const isMinLength = formData.password.length >= 8
  const hasNumber = /\d/.test(formData.password)
  const hasUpper = /[A-Z]/.test(formData.password)
  const isPasswordValid = isMinLength && hasNumber && hasUpper

  // Kiểm tra sơ bộ để báo lỗi nhanh. Server luôn kiểm tra lại độc lập, nên đây không phải lớp bảo vệ.
  const validate = () => {
    const errs = {}
    if (!formData.fullName.trim()) errs.fullName = 'Họ tên không được để trống'
    if (!/^\d{10,11}$/.test(formData.phone.trim())) errs.phone = 'Số điện thoại gồm 10–11 chữ số'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) errs.email = 'Định dạng email chưa hợp lệ'
    if (!isPasswordValid) errs.password = 'Mật khẩu cần ít nhất 8 ký tự, 1 số và 1 chữ hoa'
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  const handleRegister = async (e) => {
    e.preventDefault()
    if (loading) return
    setFormError('')
    setNotice('')
    if (!validate()) return
    setLoading(true)
    try {
      await register({
        fullName: formData.fullName.trim(),
        phone: formData.phone.trim(),
        email: formData.email.trim(),
        password: formData.password,
      })
      setStage('otp')
      setResendIn(60)
      setErrors({})
      setLoading(false)
    } catch (err) {
      // Lỗi theo từng trường do server trả về (trùng email/SĐT, sai định dạng...) hiện ngay dưới ô nhập
      setErrors(err.fieldErrors || {})
      setFormError(err.message)
      setLoading(false)
    }
  }

  const handleVerifyOtp = async (e) => {
    e.preventDefault()
    if (loading) return
    setLoading(true)
    setFormError('')
    setNotice('')
    setErrors({})
    try {
      await verifyRegistrationOtp({ email: formData.email.trim(), otp: otp.trim() })
      setProfileAvatar('MEMBER', avatar)
      setDone(true)
      setTimeout(() => navigate('/login', { state: { registered: true } }), 1200)
    } catch (err) {
      setErrors(err.fieldErrors || {})
      setFormError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleResendOtp = async () => {
    if (loading || resendIn > 0) return
    setLoading(true)
    setFormError('')
    try {
      await register({ ...formData, fullName: formData.fullName.trim(), phone: formData.phone.trim(), email: formData.email.trim() })
      setResendIn(60)
      setNotice('Mã OTP mới đã được gửi tới email của bạn.')
    } catch (err) {
      setFormError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const set = (k) => (e) => setFormData({ ...formData, [k]: e.target.value })
  const chk = (ok) => `p-1.5 rounded-lg border text-center font-medium ${ok ? 'bg-emerald-950/50 border-emerald-800 text-emerald-400' : 'bg-slate-950 border-slate-800 text-slate-500'}`

  return (
    <div className="min-h-screen bg-slate-950 flex items-start sm:items-center justify-center p-4 py-8">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-2xl relative">
        <div className="text-center mb-6">
          <h1 className="text-2xl font-black text-white">Tạo tài khoản Hội viên</h1>
          <p className="text-xs text-slate-400 mt-1">Đăng ký để mua gói tập và bắt đầu lịch trình luyện tập cùng HLV</p>
        </div>

        {done && (
          <div role="status" className="mb-4 rounded-xl border border-emerald-800 bg-emerald-950/50 p-3 text-xs text-emerald-300">
            ✓ Đăng ký thành công! Đang chuyển tới trang đăng nhập...
          </div>
        )}
        {formError && !done && (
          <div role="alert" className="mb-4 rounded-xl border border-rose-800 bg-rose-950/40 p-3 text-xs text-rose-300">
            ⚠️ {formError}
          </div>
        )}
        {notice && !done && <div role="status" className="mb-4 rounded-xl border border-emerald-800 bg-emerald-950/50 p-3 text-xs text-emerald-300">✓ {notice}</div>}

        {stage === 'details' ? <form onSubmit={handleRegister} className="space-y-3.5" noValidate>
          <AvatarPicker value={avatar} onChange={setAvatar} />
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Họ và tên <span className="text-rose-400">*</span></label>
            <input type="text" placeholder="Nguyễn Văn A" value={formData.fullName} onChange={set('fullName')} className={inputCls} />
            {errors.fullName && <p className="text-[11px] text-rose-400 mt-1">⚠️ {errors.fullName}</p>}
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Số điện thoại <span className="text-rose-400">*</span></label>
            <input type="tel" placeholder="0901234567" value={formData.phone} onChange={set('phone')} className={inputCls} />
            {errors.phone && <p className="text-[11px] text-rose-400 mt-1">⚠️ {errors.phone}</p>}
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Email <span className="text-rose-400">*</span></label>
            <input type="email" placeholder="member@example.com" value={formData.email} onChange={set('email')} className={inputCls} />
            {errors.email && <p className="text-[11px] text-rose-400 mt-1">⚠️ {errors.email}</p>}
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Mật khẩu đăng nhập <span className="text-rose-400">*</span></label>
            <input type="password" autoComplete="new-password" placeholder="Mật khẩu tối thiểu 8 ký tự" value={formData.password} onChange={set('password')} className={inputCls} />
            <div className="grid grid-cols-3 gap-1.5 mt-2 text-[10px]">
              <div className={chk(isMinLength)}>{isMinLength ? '✓' : '•'} ≥ 8 ký tự</div>
              <div className={chk(hasNumber)}>{hasNumber ? '✓' : '•'} Ít nhất 1 số</div>
              <div className={chk(hasUpper)}>{hasUpper ? '✓' : '•'} 1 chữ hoa</div>
            </div>
            {errors.password && <p className="text-[11px] text-rose-400 mt-1">⚠️ {errors.password}</p>}
          </div>

          <button type="submit" disabled={loading || done} className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs shadow-lg shadow-emerald-500/20 transition mt-2 disabled:opacity-60 disabled:cursor-not-allowed">
            {loading ? 'Đang tạo tài khoản...' : 'Tạo tài khoản'}
          </button>
        </form> : <form onSubmit={handleVerifyOtp} className="space-y-4" noValidate>
          <p className="text-sm text-slate-300">Nhập mã 6 chữ số vừa gửi đến <strong className="text-white">{formData.email}</strong>. Mã có hiệu lực trong 10 phút.</p>
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Mã OTP</label>
            <input type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="123456" value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))} className={inputCls} />
            {errors.otp && <p className="text-[11px] text-rose-400 mt-1">⚠️ {errors.otp}</p>}
          </div>
          <button type="submit" disabled={loading || otp.length !== 6 || done} className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs disabled:opacity-60">{loading ? 'Đang xác minh...' : 'Xác minh email và tạo tài khoản'}</button>
          <button type="button" onClick={handleResendOtp} disabled={loading || resendIn > 0} className="w-full text-xs text-emerald-400 disabled:text-slate-500">{resendIn > 0 ? `Gửi lại mã sau ${resendIn} giây` : 'Gửi lại mã OTP'}</button>
          <button type="button" onClick={() => { setStage('details'); setFormError(''); setErrors({}) }} className="w-full text-xs text-slate-400">Quay lại sửa thông tin</button>
        </form>}

        <p className="text-center text-xs text-slate-500 mt-6">
          Đã có tài khoản?{' '}
          <Link to="/login" className="text-emerald-400 hover:text-emerald-300 font-semibold">Đăng nhập</Link>
        </p>
      </div>
    </div>
  )
}
