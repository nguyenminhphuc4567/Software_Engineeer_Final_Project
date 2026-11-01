import { Link } from 'react-router-dom'
import '../../styles/fithub-improvements.css'
import { useAppData, CURRENT_MEMBER } from '../../context/AppDataContext'
import ProfileAvatar from '../../components/ProfileAvatar'
import { toDateStr, daysBetween, fmtDate, addDays } from '../../utils/datetime'

const ACTIVE = ['PENDING', 'CONFIRMED']

export default function MemberDashboard() {
  const { membership, bookings, purchases } = useAppData()
  const today = toDateStr(new Date())
  const myBookings = bookings.filter((booking) => booking.memberId === CURRENT_MEMBER.id)
  const status = membership.endDate < today ? 'Hết hạn' : 'Đang hoạt động'
  const completed = myBookings.filter((booking) => booking.status === 'COMPLETED')
  const upcoming = myBookings.filter((booking) => ACTIVE.includes(booking.status) && booking.date >= today)
    .sort((a, b) => `${a.date}${a.start}`.localeCompare(`${b.date}${b.start}`))
  const recentActivity = myBookings.filter((booking) => !ACTIVE.includes(booking.status) || booking.date < today)
    .sort((a, b) => `${b.date}${b.start}`.localeCompare(`${a.date}${a.start}`)).slice(0, 4)
  const progress = membership.totalSessions ? Math.min(100, Math.round((membership.remainingSessions / membership.totalSessions) * 100)) : 0
  const activityWeek = Array.from({ length: 7 }, (_, index) => {
    const date = toDateStr(addDays(new Date(), index - 6))
    return { date, label: new Intl.DateTimeFormat('vi-VN', { weekday: 'short' }).format(new Date(`${date}T00:00:00`)), count: completed.filter((booking) => booking.date === date).length }
  })
  const maxCount = Math.max(1, ...activityWeek.map((day) => day.count))
  const totalSpent = purchases.filter((p) => p.memberId === CURRENT_MEMBER.id && p.status === 'PAID').reduce((sum, p) => sum + Number(p.amount || 0), 0)

  return <main className="fb-page member-dashboard">
    <div className="fb-shell">
      <header className="fb-page-header member-welcome"><div><p className="fb-eyebrow">MEMBER SPACE <span>•</span> TỔNG QUAN</p><h1>Chào bạn, {CURRENT_MEMBER.name.split(' ').pop()} <span className="welcome-spark">✦</span></h1><p className="fb-subtitle">Mỗi buổi tập là một bước gần hơn tới phiên bản khỏe mạnh hơn của bạn.</p></div><Link className="fb-button fb-button--primary" to="/booking"><span aria-hidden="true">＋</span> Đặt lịch tập</Link></header>

      <section className="member-dashboard-top">
        <article className="member-plan-card">
          <div className="member-plan-top"><div><span className="member-plan-label">GÓI HỘI VIÊN CỦA BẠN</span><span className={`member-plan-status ${status === 'Đang hoạt động' ? 'is-active' : 'is-expired'}`}><i />{status}</span></div><span className="member-plan-symbol">F</span></div>
          <h2>{membership.planName}</h2><p className="member-plan-dates">{fmtDate(membership.startDate)} <span>—</span> {fmtDate(membership.endDate)} <span>· còn {Math.max(0, daysBetween(today, membership.endDate))} ngày</span></p>
          <div className="member-plan-progress"><div><span>Lượt huấn luyện cá nhân</span><strong>{membership.remainingSessions}<small> / {membership.totalSessions} còn lại</small></strong></div><div className="member-plan-track"><span style={{ width: `${progress}%` }} /></div><div className="member-plan-progress-caption"><span>Đã sử dụng {Math.max(0, membership.totalSessions - membership.remainingSessions)} buổi</span><span>{progress}% còn lại</span></div></div>
          <Link className="member-plan-link" to="/plans">Xem quyền lợi gói <span aria-hidden="true">→</span></Link>
        </article>
        <article className="member-next-card"><div className="member-section-label"><span className="member-small-icon">◷</span><span>BUỔI TẬP TIẾP THEO</span></div>
          {upcoming[0] ? <><div className="member-next-date"><strong>{upcoming[0].start}</strong><span>{fmtDate(upcoming[0].date)}</span></div><h3>{upcoming[0].ptName}</h3><p>{upcoming[0].status === 'PENDING' ? 'Đang chờ HLV xác nhận lịch của bạn' : 'HLV đã xác nhận buổi tập'}</p><Link to="/my-bookings">Xem chi tiết lịch <span aria-hidden="true">→</span></Link></> : <div className="member-next-empty"><span>✦</span><h3>Chưa có lịch tập sắp tới</h3><p>Hãy chọn một huấn luyện viên và bắt đầu lên lịch cho mục tiêu của bạn.</p><Link to="/pts">Khám phá huấn luyện viên <span aria-hidden="true">→</span></Link></div>}
        </article>
      </section>

      <section className="member-stat-row" aria-label="Thống kê luyện tập"><article><span className="member-stat-icon mint">▦</span><div><span>Lịch tập sắp tới</span><strong>{upcoming.length}</strong></div><Link to="/my-bookings" aria-label="Xem lịch tập">↗</Link></article><article><span className="member-stat-icon blue">✦</span><div><span>Buổi đã hoàn thành</span><strong>{completed.length}</strong></div><span className="member-stat-foot">Tính từ lịch tập đã lưu</span></article><article><span className="member-stat-icon gold">◷</span><div><span>Ngày còn hiệu lực</span><strong>{Math.max(0, daysBetween(today, membership.endDate))}</strong></div><Link to="/plans" aria-label="Xem gói hội viên">↗</Link></article><article><span className="member-stat-icon mint">₫</span><div><span>Đã chi tiêu</span><strong className="member-spend-value">{totalSpent.toLocaleString('vi-VN')}đ</strong></div><Link to="/purchase-history" aria-label="Xem lịch sử mua hàng">↗</Link></article></section>

      <section className="member-dashboard-bottom">
        <article className="member-activity-panel"><div className="member-panel-heading"><div><p className="fb-eyebrow">TIẾN ĐỘ LUYỆN TẬP</p><h2>Hoạt động 7 ngày gần đây</h2></div><span className="member-chart-badge"><i /> Buổi hoàn thành</span></div><div className="member-activity-chart" role="img" aria-label="Biểu đồ số buổi tập đã hoàn thành trong 7 ngày gần đây">{activityWeek.map((day) => <div className="member-activity-day" key={day.date}><strong>{day.count || ''}</strong><div className="member-activity-track"><span style={{ height: `${day.count ? Math.max(12, day.count / maxCount * 100) : 4}%` }} /></div><span>{day.label}</span></div>)}</div><p className="member-chart-note">Tiến độ được tổng hợp từ các buổi đã hoàn thành trong lịch tập.</p></article>
        <article className="member-recent-panel"><div className="member-panel-heading"><div><p className="fb-eyebrow">CẬP NHẬT MỚI NHẤT</p><h2>Hoạt động gần đây</h2></div><Link to="/my-bookings">Tất cả <span aria-hidden="true">→</span></Link></div>{recentActivity.length ? <div className="member-recent-list">{recentActivity.map((booking) => <div className="member-recent-item" key={booking.id}><span className={`member-recent-icon ${booking.status === 'COMPLETED' ? 'is-complete' : ''}`}>{booking.status === 'COMPLETED' ? '✓' : '◷'}</span><div><strong>{booking.status === 'COMPLETED' ? 'Hoàn thành buổi tập' : booking.status === 'CANCELLED' ? 'Đã hủy lịch tập' : booking.status === 'REJECTED' ? 'Yêu cầu bị từ chối' : 'Buổi tập đã diễn ra'}</strong><span>{booking.ptName} · {fmtDate(booking.date)}</span></div><span className="member-recent-time">{booking.start}</span></div>)}</div> : <div className="member-recent-empty"><span>◷</span><p>Hoạt động của bạn sẽ xuất hiện ở đây sau buổi tập đầu tiên.</p></div>}</article>
      </section>
      <section className="member-profile-strip"><ProfileAvatar role="MEMBER" name={CURRENT_MEMBER.name} size={42} /><div><span>HỘI VIÊN</span><strong>{CURRENT_MEMBER.name}</strong></div><div className="member-profile-details"><span>Mã hội viên</span><strong>{CURRENT_MEMBER.id}</strong></div><div className="flex flex-wrap gap-3"><Link to="/plans">Gói hội viên <span aria-hidden="true">→</span></Link><Link to="/purchase-history">Lịch sử mua hàng <span aria-hidden="true">→</span></Link></div></section>
    </div>
  </main>
}
