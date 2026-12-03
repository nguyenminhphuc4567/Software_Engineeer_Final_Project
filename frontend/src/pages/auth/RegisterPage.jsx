import AvatarPicker from '../../components/AvatarPicker'
import { useAppData } from '../../context/AppDataContext'
import { useAuth } from '../../context/AuthContext'
import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'

const inputCls =
  'w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500'

export default function RegisterPage() {
  const navigate = useNavigate()
  const { register } = useAuth()
  const { setProfileAvatar } = useAppData()
  const [formData, setFormData] = useState({ fullName: '', phone: '', email: '', password: '' })
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)
  const [avatar, setAvatar] = useState('') // '' nghĩa là dùng ảnh mặc định

  const isMinLength = formData.password.length >= 8
  const hasNumber = /\d/.test(formData.password)
  const hasUpper = /[A-Z]/.test(formData.password)
  const isPasswordValid = isMinLength && hasNumber && hasUpper

  const validateField = (field, value) => {
    if (field === 'fullName' && !value.trim()) return 'Họ tên không được để trống'
    if (field === 'phone' && !/^\d{10,11}$/.test(value.trim()))
      return 'Số điện thoại gồm 10–11 chữ số'
    if (field === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()))
      return 'Định dạng email chưa hợp lệ'
    if (field === 'password' && !(value.length >= 8 && /\d/.test(value) && /[A-Z]/.test(value)))
      return 'Mật khẩu cần ít nhất 8 ký tự, 1 số và 1 chữ hoa'
    return ''
  }

  // Kiểm tra sơ bộ để báo lỗi nhanh. Server luôn kiểm tra lại độc lập, nên đây không phải lớp bảo vệ.
  const validate = () => {
    const errs = {}
    if (!formData.fullName.trim()) errs.fullName = 'Họ tên không được để trống'
    if (!/^\d{10,11}$/.test(formData.phone.trim())) errs.phone = 'Số điện thoại gồm 10–11 chữ số'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim()))
      errs.email = 'Định dạng email chưa hợp lệ'
    if (!isPasswordValid) errs.password = 'Mật khẩu cần ít nhất 8 ký tự, 1 số và 1 chữ hoa'
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  const handleRegister = async (e) => {
    e.preventDefault()
    if (loading) return
    setFormError('')
    if (!validate()) return
    setLoading(true)
    try {
      await register({
        fullName: formData.fullName.trim(),
        phone: formData.phone.trim(),
        email: formData.email.trim(),
        password: formData.password,
      })
      setProfileAvatar('MEMBER', avatar)
      setDone(true)
      setTimeout(() => navigate('/login', { state: { registered: true } }), 1200)
    } catch (err) {
      // Lỗi theo từng trường do server trả về (trùng email/SĐT, sai định dạng...) hiện ngay dưới ô nhập
      setErrors(err.fieldErrors || {})
      setFormError(err.message)
      setLoading(false)
    }
  }

  const set = (k) => (e) => {
    const value = e.target.value
    setFormData((current) => ({ ...current, [k]: value }))
    if (errors[k]) setErrors((current) => ({ ...current, [k]: '' }))
  }
  const chk = (ok) =>
    `p-1.5 rounded-lg border text-center font-medium ${ok ? 'bg-emerald-950/50 border-emerald-800 text-emerald-400' : 'bg-slate-950 border-slate-800 text-slate-500'}`

  return (
    <div className="min-h-screen bg-slate-950 flex items-start sm:items-center justify-center p-4 py-8">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-2xl relative">
        <div className="text-center mb-6">
          <h1 className="text-2xl font-black text-white">Tạo tài khoản Hội viên</h1>
          <p className="text-sm text-slate-400 mt-1">
            Đăng ký để mua gói tập và bắt đầu lịch trình luyện tập cùng HLV
          </p>
        </div>

        {done && (
          <div
            role="status"
            className="mb-4 rounded-xl border border-emerald-800 bg-emerald-950/50 p-3 text-sm text-emerald-300"
          >
            ✓ Đăng ký thành công! Đang chuyển tới trang đăng nhập...
          </div>
        )}
        {formError && !done && (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-rose-800 bg-rose-950/40 p-3 text-sm text-rose-300"
          >
            ⚠️ {formError}
          </div>
        )}

        <form onSubmit={handleRegister} className="space-y-3.5" noValidate>
          <AvatarPicker value={avatar} onChange={setAvatar} />
          <div>
            <label
              htmlFor="register-full-name"
              className="block text-sm font-semibold text-slate-300 mb-1"
            >
              Họ và tên <span className="text-rose-400">*</span>
            </label>
            <input
              id="register-full-name"
              type="text"
              required
              placeholder="Nguyễn Văn A"
              value={formData.fullName}
              onChange={set('fullName')}
              onBlur={() =>
                setErrors((current) => ({
                  ...current,
                  fullName: validateField('fullName', formData.fullName),
                }))
              }
              aria-invalid={Boolean(errors.fullName)}
              aria-describedby={errors.fullName ? 'register-full-name-error' : undefined}
              className={inputCls}
            />
            {errors.fullName && (
              <p id="register-full-name-error" className="text-sm text-rose-400 mt-1">
                ⚠️ {errors.fullName}
              </p>
            )}
          </div>
          <div>
            <label
              htmlFor="register-phone"
              className="block text-sm font-semibold text-slate-300 mb-1"
            >
              Số điện thoại <span className="text-rose-400">*</span>
            </label>
            <input
              id="register-phone"
              type="tel"
              required
              placeholder="0901234567"
              value={formData.phone}
              onChange={set('phone')}
              onBlur={() =>
                setErrors((current) => ({
                  ...current,
                  phone: validateField('phone', formData.phone),
                }))
              }
              aria-invalid={Boolean(errors.phone)}
              aria-describedby={errors.phone ? 'register-phone-error' : undefined}
              className={inputCls}
            />
            {errors.phone && (
              <p id="register-phone-error" className="text-sm text-rose-400 mt-1">
                ⚠️ {errors.phone}
              </p>
            )}
          </div>
          <div>
            <label
              htmlFor="register-email"
              className="block text-sm font-semibold text-slate-300 mb-1"
            >
              Email <span className="text-rose-400">*</span>
            </label>
            <input
              id="register-email"
              type="email"
              required
              placeholder="member@example.com"
              value={formData.email}
              onChange={set('email')}
              onBlur={() =>
                setErrors((current) => ({
                  ...current,
                  email: validateField('email', formData.email),
                }))
              }
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'register-email-error' : undefined}
              className={inputCls}
            />
            {errors.email && (
              <p id="register-email-error" className="text-sm text-rose-400 mt-1">
                ⚠️ {errors.email}
              </p>
            )}
          </div>
          <div>
            <label
              htmlFor="register-password"
              className="block text-sm font-semibold text-slate-300 mb-1"
            >
              Mật khẩu đăng nhập <span className="text-rose-400">*</span>
            </label>
            <input
              id="register-password"
              type="password"
              required
              autoComplete="new-password"
              placeholder="Mật khẩu tối thiểu 8 ký tự"
              value={formData.password}
              onChange={set('password')}
              onBlur={() =>
                setErrors((current) => ({
                  ...current,
                  password: validateField('password', formData.password),
                }))
              }
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? 'register-password-error' : undefined}
              className={inputCls}
            />
            {errors.password && (
              <p id="register-password-error" className="text-sm text-rose-400 mt-1">
                ⚠️ {errors.password}
              </p>
            )}
            <div className="grid grid-cols-3 gap-1.5 mt-2 text-sm">
              <div className={chk(isMinLength)}>{isMinLength ? '✓' : '•'} ≥ 8 ký tự</div>
              <div className={chk(hasNumber)}>{hasNumber ? '✓' : '•'} Ít nhất 1 số</div>
              <div className={chk(hasUpper)}>{hasUpper ? '✓' : '•'} 1 chữ hoa</div>
            </div>
            {errors.password && <p className="text-sm text-rose-400 mt-1">⚠️ {errors.password}</p>}
          </div>

          <button
            type="submit"
            disabled={loading || done}
            className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm shadow-lg shadow-emerald-500/20 transition mt-2 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {loading ? 'Đang tạo tài khoản...' : 'Tạo tài khoản'}
          </button>
        </form>

        <p className="text-center text-sm text-slate-500 mt-6">
          Đã có tài khoản?{' '}
          <Link to="/login" className="text-emerald-400 hover:text-emerald-300 font-semibold">
            Đăng nhập
          </Link>
        </p>
      </div>
    </div>
  )
}
