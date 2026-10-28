import { Link, useLocation, useNavigate } from 'react-router-dom'

const MEMBER_LINKS = [
  { to: '/plans', label: 'Gói tập (Plans)' },
  { to: '/pts', label: 'Danh sách HLV (PTs)' },
  { to: '/booking', label: 'Đặt lịch PT' },
  { to: '/my-bookings', label: 'Lịch tập của tôi' },
]

const PT_LINKS = [
  { to: '/pt/bookings', label: 'Yêu cầu booking' },
  { to: '/pt/schedule', label: 'Lịch làm việc' },
]

function NavigateBar() {
  const location = useLocation()
  const navigate = useNavigate()

  const role = localStorage.getItem('role') || 'MEMBER'
  const links = role === 'PT' ? PT_LINKS : MEMBER_LINKS
  const home = role === 'PT' ? '/pt/bookings' : '/plans'

  // Dữ liệu giả, sau này lấy từ API
  const user = { name: 'Nguyễn Chí Nguyên', remainingSessions: 8 }

  const handleLogout = () => {
    // FR-03: hủy phiên làm việc ngay
    localStorage.removeItem('token')
    localStorage.removeItem('role')
    navigate('/login')
  }

  return (
    <nav className="navbar">
      <Link to={home} className="nav-brand">
        <span>⚡ FitHub Center</span>
      </Link>

      <div className="nav-links">
        {links.map((l) => (
          <Link key={l.to} to={l.to} className={location.pathname.startsWith(l.to) ? 'active' : ''}>
            {l.label}
          </Link>
        ))}
      </div>

      <div className="nav-user">
        {role === 'PT' ? (
          <span className="nav-session-badge">HLV <strong>{user.name}</strong></span>
        ) : (
          <span className="nav-session-badge">
            PT: <strong>{user.remainingSessions}</strong> buổi còn lại
          </span>
        )}
        <button onClick={handleLogout} className="btn-logout" title="Đăng xuất">
          Đăng xuất
        </button>
      </div>
    </nav>
  )
}

export default NavigateBar