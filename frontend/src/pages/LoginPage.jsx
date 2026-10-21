import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'

function LoginPage() {
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const navigate = useNavigate()

  const handleSubmit = (e) => {
    e.preventDefault()

    if (!identifier || !password) {
      setError('Vui lòng nhập đầy đủ Email/SĐT và mật khẩu')
      return
    }

    // Dữ liệu giả: sau này sẽ thay bằng gọi API backend
    if (identifier === 'member@test.com' && password === 'Abc12345') {
      setError('')
      navigate('/plans')
    } else {
      setError('Email/SĐT hoặc mật khẩu không đúng')
    }
  }

  return (
    <div className="auth-page">
      <form className="auth-form" onSubmit={handleSubmit}>
        <h2>Đăng nhập</h2>

        <label>Email hoặc SĐT <span className="required">*</span></label>
        <input
          type="text"
          placeholder="member@test.com"
          value={identifier}
          onChange={(e) => setIdentifier(e.target.value)}
        />

        <label>Mật khẩu <span className="required">*</span></label>
        <input
          type="password"
          placeholder="Nhập mật khẩu"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        {error && <p className="error-text">{error}</p>}

        <button type="submit">Đăng nhập</button>

        <p>Chưa có tài khoản? <Link to="/register">Đăng ký</Link></p>
      </form>
    </div>
  )
}

export default LoginPage