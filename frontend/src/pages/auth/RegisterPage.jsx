import AvatarPicker from '../../components/AvatarPicker'
import { useAppData } from '../../context/AppDataContext'
import { useAuth } from '../../context/AuthContext'
import { api } from '../../services/http'
import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'

const inputCls = 'w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500'

export default function RegisterPage() {
  const navigate = useNavigate()
  const { register } = useAuth()
  const { setProfileAvatar } = useAppData()
  const [accountType, setAccountType] = useState('MEMBER')
  const [formData, setFormData] = useState({ fullName: '', phone: '', email: '', password: '', specialties: '', bio: '', gender: 'OTHER', experienceYears: '0' })
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)
  const [avatar, setAvatar] = useState('') // '' nghĩa là dùng ảnh mặc định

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
    if (!validate()) return
    setLoading(true)
    try {
      const common = {
        fullName: formData.fullName.trim(),
        phone: formData.phone.trim(),
        email: formData.email.trim(),
        password: formData.password,
      }
      if (accountType === 'PT') {
        await api.registerPt({
          ...common,
          specialties: formData.specialties.split(',').map((value) => value.trim()).filter(Boolean),
          bio: formData.bio.trim(),
          gender: formData.gender,
          experienceYears: Number(formData.experienceYears) || 0,
        })
      } else {
        await register(common)
        setProfileAvatar('MEMBER', avatar)
      }
      setDone(true)
      if (accountType === 'MEMBER') setTimeout(() => navigate('/login', { state: { registered: true } }), 1200)
    } catch (err) {
      // Lỗi theo từng trường do server trả về (trùng email/SĐT, sai định dạng...) hiện ngay dưới ô nhập
      setErrors(err.fieldErrors || {})
      setFormError(err.message)
      setLoading(false)
    }
  }

  const set = (k) => (e) => setFormData({ ...formData, [k]: e.target.value })
  const chk = (ok) => `p-1.5 rounded-lg border text-center font-medium ${ok ? 'bg-emerald-950/50 border-emerald-800 text-emerald-400' : 'bg-slate-950 border-slate-800 text-slate-500'}`

  return (
    <div className="min-h-screen bg-slate-950 flex items-start sm:items-center justify-center p-4 py-8">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-2xl relative">
        <div className="text-center mb-6">
          <h1 className="text-2xl font-black text-white">{accountType === 'PT' ? 'Đăng ký làm Huấn luyện viên PT' : 'Tạo tài khoản Hội viên'}</h1>
          <p className="text-xs text-slate-400 mt-1">{accountType === 'PT' ? 'Gửi hồ sơ để Admin xem xét trước khi kích hoạt tài khoản.' : 'Đăng ký để mua gói tập và bắt đầu lịch trình luyện tập cùng HLV'}</p>
        </div>

        <div className="mb-5 grid grid-cols-2 gap-2 rounded-xl bg-slate-950 p-1">
          <button type="button" onClick={() => { setAccountType('MEMBER'); setDone(false); setFormError(''); setErrors({}) }} className={`rounded-lg px-3 py-2 text-xs font-bold ${accountType === 'MEMBER' ? 'bg-emerald-500 text-slate-950' : 'text-slate-400 hover:text-white'}`}>Hội viên</button>
          <button type="button" onClick={() => { setAccountType('PT'); setDone(false); setFormError(''); setErrors({}) }} className={`rounded-lg px-3 py-2 text-xs font-bold ${accountType === 'PT' ? 'bg-emerald-500 text-slate-950' : 'text-slate-400 hover:text-white'}`}>Huấn luyện viên PT</button>
        </div>

        {done && <div role="status" className="mb-4 rounded-xl border border-emerald-800 bg-emerald-950/50 p-3 text-xs text-emerald-300">✓ {accountType === 'PT' ? 'Đã gửi hồ sơ PT. Bạn có thể đăng nhập sau khi Admin duyệt.' : 'Đăng ký thành công! Đang chuyển tới trang đăng nhập...'}</div>}
        {formError && !done && <div role="alert" className="mb-4 rounded-xl border border-rose-800 bg-rose-950/40 p-3 text-xs text-rose-300">⚠️ {formError}</div>}

        <form onSubmit={handleRegister} className="space-y-3.5" noValidate>
          {accountType === 'MEMBER' && <AvatarPicker value={avatar} onChange={setAvatar} />}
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
          {accountType === 'PT' && (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Chuyên môn (cách nhau bằng dấu phẩy)</label>
                <input type="text" placeholder="Gym, Tăng cơ, Giảm mỡ" value={formData.specialties} onChange={set('specialties')} className={inputCls} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Giới tính</label>
                  <select value={formData.gender} onChange={set('gender')} className={inputCls}>
                    <option value="OTHER">Khác / Không muốn nêu</option><option value="MALE">Nam</option><option value="FEMALE">Nữ</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Kinh nghiệm (năm)</label>
                  <input type="number" min="0" max="60" value={formData.experienceYears} onChange={set('experienceYears')} className={inputCls} />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Giới thiệu bản thân</label>
                <textarea rows={3} maxLength={2000} placeholder="Kinh nghiệm, chứng chỉ, phong cách huấn luyện..." value={formData.bio} onChange={set('bio')} className={inputCls} />
                {errors.bio && <p className="text-[11px] text-rose-400 mt-1">⚠️ {errors.bio}</p>}
              </div>
            </>
          )}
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
        </form>

        <p className="text-center text-xs text-slate-500 mt-6">
          Đã có tài khoản?{' '}
          <Link to="/login" className="text-emerald-400 hover:text-emerald-300 font-semibold">Đăng nhập</Link>
        </p>
      </div>
    </div>
  )
}
