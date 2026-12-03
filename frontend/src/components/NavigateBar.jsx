import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useMembership, EMPTY_MEMBERSHIP } from '../context/MembershipContext'
import { useAuth } from '../context/AuthContext'
import { api } from '../services/http'
import ProfileAvatar from './ProfileAvatar'
import ClayNavIcon from './ClayNavIcon'

function NavigateBar() {
  const location = useLocation()
  const navigate = useNavigate()
  const { membership: memberMembership, refresh: refreshMembership } = useMembership()
  const membership = memberMembership || EMPTY_MEMBERSHIP
  const { user, logout } = useAuth()

  const role = user?.role || 'MEMBER' // role lấy từ phiên đã xác thực với server
  const [pendingCount, setPendingCount] = useState(0)
  const profileName =
    role === 'PT'
      ? user?.fullName || user?.email || 'Huấn luyện viên'
      : user?.fullName || user?.email || 'Hội viên'
  const fallbackAvatar = role === 'PT' ? user?.avatar || undefined : undefined

  useEffect(() => {
    if (role === 'MEMBER') {
      refreshMembership().catch(() => {})
    }
  }, [role, user?.id, refreshMembership])

  useEffect(() => {
    if (role !== 'PT') {
      setPendingCount(0)
      return undefined
    }
    let active = true
    api
      .ptBookings()
      .then((rows) => {
        if (active)
          setPendingCount((rows || []).filter((booking) => booking.status === 'PENDING').length)
      })
      .catch(() => {
        if (active) setPendingCount(0)
      })
    return () => {
      active = false
    }
  }, [role, user?.id])

  const links =
    role === 'PT'
      ? [
          { to: '/pt/dashboard', label: 'Tổng quan', icon: 'home' },
          {
            to: '/pt/bookings',
            label: `Yêu cầu booking${pendingCount ? ` (${pendingCount})` : ''}`,
            icon: 'calendar',
          },
          { to: '/pt/schedule', label: 'Lịch làm việc', icon: 'clock' },
          { to: '/pt/feedback', label: 'Phản ánh dịch vụ', icon: 'message' },
        ]
      : [
          { to: '/member-dashboard', label: 'Tổng quan', icon: 'home' },
          { to: '/pts', label: 'Khám phá HLV', icon: 'search' },
          { to: '/booking', label: 'Đặt lịch tập', icon: 'clock' },
          { to: '/my-bookings', label: 'Lịch của tôi', icon: 'calendar' },
          { to: '/plans', label: 'Gói hội viên', icon: 'bag' },
          { to: '/purchase-history', label: 'Lịch sử mua hàng', icon: 'history' },
          { to: '/member-feedback', label: 'Phản ánh dịch vụ', icon: 'message' },
        ]
  const home = role === 'PT' ? '/pt/dashboard' : '/member-dashboard'

  const handleLogout = () => {
    // FR-03: hủy phiên làm việc ngay (xóa token, role và danh tính)
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <nav className="navbar">
      <div className="nav-top">
        <Link to={home} className="nav-brand">
          <span className="nav-brand-mark">F</span>
          <span>
            fithub<span className="nav-brand-period">.</span>
          </span>
        </Link>
        <span className="nav-workspace">FITNESS CLUB</span>
      </div>
      <div className="nav-section-label">WORKSPACE</div>
      <div className="nav-links">
        {links.map((l) => {
          const isActive =
            l.to === '/member-dashboard' || l.to === '/pt/dashboard'
              ? location.pathname === l.to
              : location.pathname.startsWith(l.to)
          return (
            <Link key={l.to} to={l.to} className={isActive ? 'active' : ''}>
              <span className="nav-link-icon" aria-hidden="true">
                <ClayNavIcon name={l.icon} active={isActive} size={22} />
              </span>
              {l.label}
            </Link>
          )
        })}
      </div>

      <div className="nav-user">
        <div className="nav-account">
          <ProfileAvatar role={role} name={profileName} fallbackSrc={fallbackAvatar} size={38} />
          <div>
            <strong>{profileName}</strong>
            <span>{role === 'PT' ? 'Huấn luyện viên' : 'Hội viên'}</span>
          </div>
        </div>
        {role === 'PT' ? (
          <span className="nav-session-badge">
            HLV <strong>{profileName}</strong>
          </span>
        ) : (
          <span className="nav-session-badge" style={{ color: '#45413a' }}>
            PT:{' '}
            <strong style={{ color: '#18181b', fontWeight: 800 }}>
              {membership?.remainingSessions ?? 0}
            </strong>{' '}
            buổi còn lại
          </span>
        )}
        <button onClick={handleLogout} className="btn-logout" title="Đăng xuất">
          <span aria-hidden="true">↪</span> Đăng xuất
        </button>
      </div>
    </nav>
  )
}

export default NavigateBar
