import '../../styles/fithub-improvements.css'

const DEMO_MEMBER = {
  name: 'Nguyễn Văn A',
  email: 'member@test.com',
  phone: 'Chưa cập nhật số điện thoại',
  plan: 'Gói Pro · 3 tháng',
  membershipStatus: 'Đang hoạt động',
  expiresAt: '2026-12-31',
  remainingSessions: 8,
  completedSessions: 12,
}

function formatDate(value) {
  return new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: 'long', year: 'numeric' }).format(new Date(`${value}T00:00:00`))
}

export default function MemberDashboard() {
  return (
    <main className="fb-page">
      <div className="fb-shell">
        <header className="fb-page-header">
          <div><p className="fb-eyebrow">FITNESS CENTER <span>•</span> TỔNG QUAN</p><h1>Xin chào, {DEMO_MEMBER.name}</h1><p className="fb-subtitle">Thông tin hội viên và gói tập hiện tại của bạn.</p></div>
          <div className="fb-header-mark" aria-hidden="true">✦</div>
        </header>
        <section className="fb-dashboard-grid" aria-label="Tổng quan hội viên">
          <article className="fb-panel fb-membership-panel">
            <div className="fb-card-top"><span className="fb-eyebrow">MEMBERSHIP HIỆN TẠI</span><span className="fb-status fb-status--confirmed">● {DEMO_MEMBER.membershipStatus}</span></div>
            <h2>{DEMO_MEMBER.plan}</h2><p className="fb-subtitle">Hiệu lực đến {formatDate(DEMO_MEMBER.expiresAt)}</p>
            <div className="fb-session-meter"><div><span>Số buổi PT còn lại</span><strong>{DEMO_MEMBER.remainingSessions}</strong></div><div className="fb-meter-track"><span style={{ width: `${Math.min(100, DEMO_MEMBER.remainingSessions * 10)}%` }} /></div></div>
          </article>
          <article className="fb-panel fb-stat-panel"><span className="fb-stat-icon" aria-hidden="true">✦</span><p>Buổi tập đã hoàn thành</p><strong>{DEMO_MEMBER.completedSessions}</strong><span className="fb-stat-footnote">Tiếp tục giữ nhịp tập luyện</span></article>
        </section>
        <section className="fb-panel fb-profile-panel">
          <div className="fb-section-heading"><div><p className="fb-eyebrow">TÀI KHOẢN</p><h2>Thông tin cá nhân</h2></div><span className="fb-profile-avatar" aria-hidden="true">{DEMO_MEMBER.name.charAt(0)}</span></div>
          <dl className="fb-profile-details"><div><dt>Họ và tên</dt><dd>{DEMO_MEMBER.name}</dd></div><div><dt>Email</dt><dd>{DEMO_MEMBER.email}</dd></div><div><dt>Số điện thoại</dt><dd>{DEMO_MEMBER.phone}</dd></div></dl>
          <p className="fb-demo-disclaimer">Đây là dữ liệu minh họa cho giao diện. Hãy nối với API/profile thực của ứng dụng trước khi sử dụng.</p>
        </section>
      </div>
    </main>
  )
}
