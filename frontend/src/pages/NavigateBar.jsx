import { Link, useLocation, useNavigate } from 'react-router-dom'

function NavigateBar() {
  const location = useLocation()
  const navigate = useNavigate()

  // Dữ liệu mô phỏng theo SRS FR-08 (có thể thay bằng auth context/redux sau này)
  const user = {
    name: 'Nguyễn Văn A',
    activeMembership: 'Gói Pro (3 Tháng)',
    remainingSessions: 8,
  }

  const handleLogout = () => {
    // FR-03: Hủy bỏ ngay phiên làm việc
    localStorage.removeItem('token')
    navigate('/login')
  }

  return (
    <nav className="navbar">
      <Link to="/plans" className="nav-brand">
        <span>⚡ FitHub Center</span>
      </Link>

      <div className="nav-links">
        <Link to="/plans" className={location.pathname === '/plans' ? 'active' : ''}>
          Gói tập (Plans)
        </Link>
        <Link to="/pts" className={location.pathname.startsWith('/pts') ? 'active' : ''}>
          Danh sách HLV (PTs)
        </Link>
        <Link to="/booking" className={location.pathname === '/booking' ? 'active' : ''}>
          Đặt lịch PT
        </Link>
        <Link to="/my-bookings" className={location.pathname === '/my-bookings' ? 'active' : ''}>
          Lịch tập của tôi
        </Link>
      </div>

      <div className="nav-user">
        <span className="nav-session-badge">
          PT: <strong>{user.remainingSessions}</strong> buổi còn lại
        </span>
        <button onClick={handleLogout} className="btn-logout" title="Đăng xuất">
          Đăng xuất
        </button>
      </div>
    </nav>
  )
}

export default NavigateBar
