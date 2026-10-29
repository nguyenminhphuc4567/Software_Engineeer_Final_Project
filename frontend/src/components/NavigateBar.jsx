import { Link, useLocation, useNavigate } from 'react-router-dom'
import { mockPTs } from '../data/mockPTs'
import { useAppData, CURRENT_PT_ID } from '../context/AppDataContext'

function NavigateBar() {
  const location = useLocation()
  const navigate = useNavigate()
  const { membership, bookings, resetDemo } = useAppData()

  const role = localStorage.getItem('role') || 'MEMBER'
  const pendingCount = bookings.filter((b) => b.ptId === CURRENT_PT_ID && b.status === 'PENDING').length
  const ptName = mockPTs.find((p) => p.id === CURRENT_PT_ID)?.name

  const links =
    role === 'PT'
      ? [
          { to: '/pt/bookings', label: `Yêu cầu booking${pendingCount ? ` (${pendingCount})` : ''}` },
          { to: '/pt/schedule', label: 'Lịch làm việc' },
        ]
      : [
          { to: '/plans', label: 'Gói tập (Plans)' },
          { to: '/pts', label: 'Danh sách HLV (PTs)' },
          { to: '/booking', label: 'Đặt lịch PT' },
          { to: '/my-bookings', label: 'Lịch tập của tôi' },
          { to: '/member-dashboard', label:'Trang cá nhân'}
        ]
  const home = role === 'PT' ? '/pt/bookings' : '/plans'

  const handleLogout = () => {
    // FR-03: hủy phiên làm việc ngay
    localStorage.removeItem('token')
    localStorage.removeItem('role')
    navigate('/login')
  }

  const handleReset = () => {
    if (window.confirm('Đưa toàn bộ dữ liệu demo (booking, lượt PT, lịch PT) về ban đầu?')) resetDemo()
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
          <span className="nav-session-badge">HLV <strong>{ptName}</strong></span>
        ) : (
          <span className="nav-session-badge">
            PT: <strong>{membership.remainingSessions}</strong> buổi còn lại
          </span>
        )}
        <button onClick={handleReset} className="btn-logout" style={{ color: '#94a3b8', borderColor: '#334155', background: 'transparent' }} title="Đưa dữ liệu demo về ban đầu">
          Reset demo
        </button>
        <button onClick={handleLogout} className="btn-logout" title="Đăng xuất">
          Đăng xuất
        </button>
      </div>
    </nav>
  )
}

export default NavigateBar