import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'

function LoginPage() {
  const [identifier, setIdentifier] = useState('member@test.com')
  const [password, setPassword] = useState('Abc12345')
  const [rememberMe, setRememberMe] = useState(true)
  const [error, setError] = useState('')
  const navigate = useNavigate()

  const handleSubmit = (e) => {
    e.preventDefault()

    if (!identifier || !password) {
      setError('Vui lòng nhập đầy đủ Email/SĐT và mật khẩu')
      return
    }

    // Mô phỏng kiểm tra đăng nhập & token 7 ngày (FR-02)
    if (identifier === 'member@test.com' && password === 'Abc12345') {
      setError('')
      localStorage.setItem('token', 'fake-jwt-token')
      if (rememberMe) {
        localStorage.setItem('remember', 'true')
      }
      navigate('/plans')
    } else {
      setError('Email/SĐT hoặc mật khẩu không đúng')
    }
  }

  return (
    <div className="auth-page">
      <form className="auth-form" onSubmit={handleSubmit}>
        <h2>Đăng nhập</h2>
        <p style={{ color: '#64748b', fontSize: '13px', margin: '0 0 12px 0' }}>
          Hệ thống Quản lý Hội viên & Đặt lịch Huấn luyện viên
        </p>

        <div className="form-group">
          <label>Email hoặc Số điện thoại <span className="required">*</span></label>
          <input
            type="text"
            placeholder="member@test.com hoặc 0901234567"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label>Mật khẩu <span className="required">*</span></label>
          <input
            type="password"
            placeholder="Nhập mật khẩu"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '4px 0' }}>
          <label style={{ fontSize: '13px', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
            />
            Ghi nhớ đăng nhập (7 ngày)
          </label>
          <a href="#forgot" onClick={(e) => { e.preventDefault(); alert('Link lấy lại mật khẩu sẽ được gửi qua email!') }} style={{ fontSize: '13px', color: '#0284c7' }}>
            Quên mật khẩu?
          </a>
        </div>

        {error && <p className="error-text">{error}</p>}

        <button type="submit" className="btn-primary" style={{ marginTop: '8px' }}>
          Đăng nhập
        </button>

        <p style={{ textAlign: 'center', marginTop: '12px', fontSize: '13px' }}>
          Chưa có tài khoản? <Link to="/register" style={{ color: '#2e7d32', fontWeight: 600 }}>Đăng ký ngay</Link>
        </p>
      </form>
    </div>
  )
}

export default LoginPage
