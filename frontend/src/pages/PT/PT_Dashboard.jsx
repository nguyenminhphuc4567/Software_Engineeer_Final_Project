import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import '../../styles/fithub-improvements.css'
import ProfileAvatar from '../../components/ProfileAvatar'
import { fmtDate, toDateStr, addDays } from '../../utils/datetime'
import { useAuth } from '../../context/AuthContext'
import { api } from '../../services/http'

const UPCOMING = ['PENDING', 'CONFIRMED']

export default function PTDashboard() {
  const { user } = useAuth()
  const [bookings, setBookings] = useState([])
  const [price, setPrice] = useState('')
  const [priceDraft, setPriceDraft] = useState('')
  const [savingPrice, setSavingPrice] = useState(false)
  const [priceMessage, setPriceMessage] = useState('')
  useEffect(() => {
    let active = true
    api.ptBookings().then((rows) => { if (active) setBookings(rows || []) }).catch(() => {})
    return () => { active = false }
  }, [user?.id])
  useEffect(() => {
    let active = true
    api.ptPrice().then(({ price: value }) => {
      if (!active) return
      const amount = Number(value ?? 0)
      setPrice(String(amount))
      setPriceDraft(String(amount))
    }).catch(() => { if (active) setPriceMessage('Không tải được giá hiện tại.') })
    return () => { active = false }
  }, [user?.id])
  const handlePriceSubmit = async (event) => {
    event.preventDefault()
    const amount = Number(priceDraft)
    if (!Number.isFinite(amount) || amount <= 0) {
      setPriceMessage('Nhập mức giá lớn hơn 0.')
      return
    }
    setSavingPrice(true)
    setPriceMessage('')
    try {
      const result = await api.updatePtPrice(amount)
      const saved = Number(result.price)
      setPrice(String(saved))
      setPriceDraft(String(saved))
      setPriceMessage('Đã cập nhật giá mỗi buổi.')
    } catch (error) {
      setPriceMessage(error?.message || 'Không thể cập nhật giá. Vui lòng thử lại.')
    } finally {
      setSavingPrice(false)
    }
  }
  const today = toDateStr(new Date())
  const trainerName = user?.fullName || user?.email || 'Huấn luyện viên'
  const mine = bookings
  const pending = mine.filter((booking) => booking.status === 'PENDING').length
  const upcoming = mine.filter((booking) => UPCOMING.includes(booking.status) && booking.date >= today)
    .sort((a, b) => `${a.date}${a.start}`.localeCompare(`${b.date}${b.start}`))
  const completed = mine.filter((booking) => booking.status === 'COMPLETED').length
  const week = Array.from({ length: 7 }, (_, index) => {
    const date = toDateStr(addDays(new Date(), index))
    return { date, label: new Intl.DateTimeFormat('vi-VN', { weekday: 'short' }).format(new Date(`${date}T00:00:00`)), count: mine.filter((booking) => booking.date === date && UPCOMING.includes(booking.status)).length }
  })
  const maxCount = Math.max(1, ...week.map((day) => day.count))

  return <main className="fb-page pt-dashboard">
    <div className="fb-shell">
      <header className="fb-page-header"><div><p className="fb-eyebrow">FITHUB CENTER <span>•</span> TRAINER SPACE</p><h1>Chào buổi tập, {trainerName.split(' ').pop()}</h1><p className="fb-subtitle">Tổng quan lịch huấn luyện và các yêu cầu cần bạn xác nhận.</p></div><div className="pt-dashboard-header-actions"><ProfileAvatar role="PT" name={trainerName} fallbackSrc={user?.avatar || undefined} size={44} /><Link className="fb-button fb-button--primary" to="/pt/schedule">Quản lý lịch làm việc <span aria-hidden="true">→</span></Link></div></header>
      <section className="fb-panel pt-price-panel">
        <div><p className="fb-eyebrow">GIÁ HUẤN LUYỆN</p><h2>Giá mỗi buổi tập</h2><p className="pt-metric-caption">Giá này sẽ hiển thị ở phần khám phá và đặt lịch của hội viên.</p>{price !== '' && <strong className="pt-current-price">Hiện tại: {Number(price).toLocaleString('vi-VN')} ₫ / buổi</strong>}</div>
        <form className="pt-price-form" onSubmit={handlePriceSubmit}>
          <label htmlFor="pt-session-price">Giá tiền (₫)</label>
          <input id="pt-session-price" type="number" min="1" step="1000" required value={priceDraft} onChange={(event) => setPriceDraft(event.target.value)} />
          <button className="fb-button fb-button--primary" type="submit" disabled={savingPrice}>{savingPrice ? 'Đang lưu…' : 'Cập nhật giá'}</button>
          {priceMessage && <p className="pt-price-message" role="status">{priceMessage}</p>}
        </form>
      </section>
      <section className="pt-metric-grid" aria-label="Thống kê huấn luyện viên">
        <article className="fb-panel pt-metric-card"><span className="pt-metric-icon">◷</span><p>Yêu cầu chờ xác nhận</p><strong>{pending}</strong><Link to="/pt/bookings">Xem yêu cầu <span aria-hidden="true">↗</span></Link></article>
        <article className="fb-panel pt-metric-card"><span className="pt-metric-icon pt-metric-icon--blue">▣</span><p>Buổi sắp tới</p><strong>{upcoming.length}</strong><span className="pt-metric-caption">Lịch đã xác nhận và đang chờ</span></article>
        <article className="fb-panel pt-metric-card"><span className="pt-metric-icon pt-metric-icon--violet">✦</span><p>Buổi đã hoàn thành</p><strong>{completed}</strong><span className="pt-metric-caption">Tổng số trong dữ liệu hiện có</span></article>
      </section>
      <section className="pt-dashboard-grid">
        <article className="fb-panel pt-week-panel"><div className="pt-panel-heading"><div><p className="fb-eyebrow">LỊCH TRONG TUẦN</p><h2>Nhịp huấn luyện</h2></div><span className="pt-panel-hint">7 ngày tới</span></div><div className="pt-week-chart" role="img" aria-label="Số buổi đã đặt mỗi ngày trong 7 ngày tới">{week.map((day) => <div className="pt-week-column" key={day.date}><strong>{day.count || ''}</strong><div className="pt-week-track"><span style={{ height: `${day.count ? Math.max(14, (day.count / maxCount) * 100) : 5}%` }} /></div><span>{day.label}</span><small>{day.date.slice(-2)}</small></div>)}</div><div className="pt-chart-legend"><span /> Buổi đã đặt</div></article>
        <article className="fb-panel pt-agenda-panel"><div className="pt-panel-heading"><div><p className="fb-eyebrow">LỊCH SẮP TỚI</p><h2>Tiếp theo của bạn</h2></div><Link to="/pt/bookings">Tất cả <span aria-hidden="true">→</span></Link></div>
          {upcoming.length ? <div className="pt-agenda-list">{upcoming.slice(0, 4).map((booking) => <div className="pt-agenda-item" key={booking.id}><div className="pt-agenda-date"><strong>{booking.start}</strong><span>{fmtDate(booking.date)}</span></div><div className="pt-agenda-person"><strong>{booking.memberName}</strong><span>{booking.status === 'PENDING' ? 'Đang chờ xác nhận' : 'Đã xác nhận'} · {booking.id}</span></div><span className={`pt-agenda-dot ${booking.status === 'PENDING' ? 'is-pending' : ''}`} /></div>)}</div> : <div className="pt-agenda-empty"><span>✓</span><strong>Lịch của bạn đang trống</strong><p>Các yêu cầu đặt lịch mới sẽ hiện ở đây.</p></div>}
        </article>
      </section>
      <section className="pt-quick-actions"><div><p className="fb-eyebrow">THAO TÁC NHANH</p><h2>Sẵn sàng cho ngày mới?</h2><p>Cập nhật khung giờ làm việc để hội viên có thể đặt lịch.</p></div><div><Link className="fb-button fb-button--primary" to="/pt/schedule">Mở lịch làm việc</Link><Link className="fb-button fb-button--secondary" to="/pt/bookings">Quản lý booking</Link></div></section>
    </div>
  </main>
}
