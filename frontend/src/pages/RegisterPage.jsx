import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'

function RegisterPage() {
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

  // FR-01: Mật khẩu tối thiểu 8 ký tự, 1 số, 1 chữ hoa
  const isMinLength = formData.password.length >= 8
  const hasNumber = /\d/.test(formData.password)
  const hasUpper = /[A-Z]/.test(formData.password)
  const isPasswordValid = isMinLength && hasNumber && hasUpper

  const validate = () => {
    const errs = {}
    if (!formData.fullName.trim()) errs.fullName = 'Họ tên không được để trống'
    if (!formData.phone.trim() || !/^\d{10,11}$/.test(formData.phone)) errs.phone = 'Số điện thoại gồm 10-11 chữ số'
    if (!formData.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) errs.email = 'Email không hợp lệ'
    if (!isPasswordValid) errs.password = 'Mật khẩu chưa đáp ứng đủ yêu cầu an toàn'
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  const handleRegister = (e) => {
    e.preventDefault()
    if (!validate()) return
    // Kích hoạt popup OTP theo FR-01
    setShowOtpModal(true)
  }

  const handleVerifyOtp = (e) => {
    e.preventDefault()
    if (otp === '123456' || otp.length === 6) {
      alert('Đăng ký tài khoản thành công! Vui lòng đăng nhập.')
      navigate('/login')
    } else {
      setOtpError('Mã OTP không hợp lệ hoặc đã hết hạn (Mã mẫu: 123456)')
    }
  }

  return (
    <div className="auth-page">
      <form className="auth-form" onSubmit={handleRegister}>
        <h2>Tạo tài khoản mới</h2>
        <p style={{ color: '#64748b', fontSize: '13px', margin: '0 0 12px 0' }}>
          Đăng ký để trở thành hội viên và đặt lịch tập
        </p>

        <div className="form-group">
          <label>Họ và tên <span className="required">*</span></label>
          <input
            type="text"
            placeholder="Nguyễn Văn A"
            value={formData.fullName}
            onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
          />
          {errors.fullName && <p className="error-text">{errors.fullName}</p>}
        </div>

        <div className="form-group">
          <label>Số điện thoại <span className="required">*</span></label>
          <input
            type="tel"
            placeholder="0901234567"
            value={formData.phone}
            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
          />
          {errors.phone && <p className="error-text">{errors.phone}</p>}
        </div>

        <div className="form-group">
          <label>Email <span className="required">*</span></label>
          <input
            type="email"
            placeholder="name@example.com"
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
          />
          {errors.email && <p className="error-text">{errors.email}</p>}
        </div>

        <div className="form-group">
          <label>Mật khẩu <span className="required">*</span></label>
          <input
            type="password"
            placeholder="Tạo mật khẩu"
            value={formData.password}
            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
          />
          <ul className="password-checklist">
            <li className={isMinLength ? 'valid' : ''}>
              {isMinLength ? '✓' : '•'} Tối thiểu 8 ký tự
            </li>
            <li className={hasNumber ? 'valid' : ''}>
              {hasNumber ? '✓' : '•'} Chứa ít nhất 1 chữ số
            </li>
            <li className={hasUpper ? 'valid' : ''}>
              {hasUpper ? '✓' : '•'} Chứa ít nhất 1 chữ hoa
            </li>
          </ul>
        </div>

        <button type="submit" className="btn-primary" style={{ marginTop: '12px' }}>
          Tiếp tục (Gửi mã OTP)
        </button>

        <p style={{ textAlign: 'center', marginTop: '12px', fontSize: '13px' }}>
          Đã có tài khoản? <Link to="/login" style={{ color: '#2e7d32', fontWeight: 600 }}>Đăng nhập</Link>
        </p>
      </form>

      {/* Modal xác thực OTP theo FR-01 */}
      {showOtpModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3>Xác thực OTP qua Email</h3>
            <p style={{ color: '#64748b' }}>
              Mã xác thực đã được gửi tới <strong>{formData.email}</strong>. Vui lòng nhập 6 chữ số:
            </p>
            <input
              type="text"
              maxLength={6}
              placeholder="123456"
              style={{ fontSize: '20px', letterSpacing: '4px', textAlign: 'center', width: '100%', padding: '12px', border: '1px solid #ccc', borderRadius: '6px' }}
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
            />
            {otpError && <p className="error-text" style={{ textAlign: 'center', marginTop: '8px' }}>{otpError}</p>}
            <div style={{ display: 'flex', gap: '10px', marginTop: '18px' }}>
              <button type="button" className="btn-secondary" style={{ flex: 1 }} onClick={() => setShowOtpModal(false)}>
                Hủy
              </button>
              <button type="button" className="btn-primary" style={{ flex: 1 }} onClick={handleVerifyOtp}>
                Xác nhận
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default RegisterPage
