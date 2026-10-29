import { useEffect, useMemo, useState } from 'react'
import '../../styles/fithub-improvements.css'

const STORAGE_KEY = 'fithub.bookings.v2'
const SEED_BOOKINGS = [
  {
    id: 'BK-20261030-101',
    ptName: 'Nguyễn Chí Nguyên',
    date: '2026-10-30',
    time: '09:00 - 09:30',
    status: 'CONFIRMED',
    note: 'Tập trung cải thiện sức bền và kỹ thuật.',
  },
  {
    id: 'BK-20261031-089',
    ptName: 'Lê Hoàng Yến',
    date: '2026-10-31',
    time: '14:00 - 14:30',
    status: 'PENDING',
    note: 'Buổi tập giãn cơ và vận động linh hoạt.',
  },
  {
    id: 'BK-20261020-012',
    ptName: 'Nguyễn Chí Nguyên',
    date: '2026-10-20',
    time: '08:30 - 09:00',
    status: 'COMPLETED',
    note: 'Đã hoàn thành buổi tập.',
  },
]

const STATUS = {
  PENDING: { label: 'Chờ xác nhận', className: 'fb-status--pending' },
  CONFIRMED: { label: 'Đã xác nhận', className: 'fb-status--confirmed' },
  COMPLETED: { label: 'Hoàn thành', className: 'fb-status--completed' },
  CANCELLED: { label: 'Đã hủy', className: 'fb-status--cancelled' },
}
const TABS = [
  { id: 'upcoming', label: 'Sắp tới' },
  { id: 'completed', label: 'Đã hoàn thành' },
  { id: 'cancelled', label: 'Đã hủy' },
]

function readBookings() {
  const saved = window.localStorage.getItem(STORAGE_KEY)
  if (!saved) return SEED_BOOKINGS
  const parsed = JSON.parse(saved)
  if (!Array.isArray(parsed)) throw new Error('Dữ liệu lịch tập không đúng định dạng.')
  return parsed
}

function formatDate(value) {
  if (!value) return 'Chưa có ngày'
  return new Intl.DateTimeFormat('vi-VN', {
    weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric',
  }).format(new Date(`${value}T00:00:00`))
}

function addThirtyMinutes(time) {
  const [hours, minutes] = time.split(':').map(Number)
  const total = hours * 60 + minutes + 30
  return `${String(Math.floor((total % 1440) / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`
}

function isRefundable(booking) {
  const start = new Date(`${booking.date}T${booking.time.slice(0, 5)}:00`)
  return Number.isFinite(start.getTime()) && start.getTime() - Date.now() >= 2 * 60 * 60 * 1000
}

function StatusBadge({ status }) {
  const item = STATUS[status] || STATUS.PENDING
  return <span className={`fb-status ${item.className}`}><span aria-hidden="true">●</span>{item.label}</span>
}

export default function My_Booking() {
  const [bookings, setBookings] = useState([])
  const [activeTab, setActiveTab] = useState('upcoming')
  const [query, setQuery] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState(null)
  const [dialog, setDialog] = useState(null)
  const [newDate, setNewDate] = useState('')
  const [newTime, setNewTime] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    try {
      setBookings(readBookings())
      setError('')
    } catch {
      setBookings(SEED_BOOKINGS)
      setError('Không đọc được lịch đã lưu trên thiết bị. Đang hiển thị dữ liệu mẫu.')
    } finally {
      setIsLoading(false)
    }
  }, [])

  const counts = useMemo(() => ({
    upcoming: bookings.filter((b) => ['PENDING', 'CONFIRMED'].includes(b.status)).length,
    completed: bookings.filter((b) => b.status === 'COMPLETED').length,
    cancelled: bookings.filter((b) => b.status === 'CANCELLED').length,
  }), [bookings])

  const visibleBookings = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase('vi')
    return bookings
      .filter((booking) => {
        const tabMatch = activeTab === 'upcoming'
          ? ['PENDING', 'CONFIRMED'].includes(booking.status)
          : activeTab === 'completed'
            ? booking.status === 'COMPLETED'
            : booking.status === 'CANCELLED'
        return tabMatch && (!normalized || `${booking.ptName} ${booking.id}`.toLocaleLowerCase('vi').includes(normalized))
      })
      .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`))
  }, [activeTab, bookings, query])

  const persist = (next) => {
    setBookings(next)
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
      setError('')
    } catch {
      setError('Không thể lưu thay đổi vào trình duyệt. Hãy kiểm tra dung lượng hoặc quyền lưu trữ.')
    }
  }

  const cancelBooking = () => {
    if (!dialog || isSaving) return
    setIsSaving(true)
    const refundable = isRefundable(dialog)
    const next = bookings.map((booking) => booking.id === dialog.id
      ? { ...booking, status: 'CANCELLED', cancelledAt: new Date().toISOString(), refundedSession: refundable }
      : booking)
    persist(next)
    setDialog(null)
    setIsSaving(false)
    setNotice({ type: 'success', text: refundable
      ? 'Đã hủy lịch. Buổi tập được hoàn lại theo quy định hủy trước ít nhất 2 giờ.'
      : 'Đã hủy lịch. Buổi tập không được hoàn vì thời điểm hủy còn dưới 2 giờ.' })
  }

  const rescheduleBooking = (event) => {
    event.preventDefault()
    if (!dialog || !newDate || !newTime || isSaving) return
    const start = new Date(`${newDate}T${newTime}:00`)
    if (!Number.isFinite(start.getTime()) || start <= new Date()) {
      setNotice({ type: 'error', text: 'Vui lòng chọn ngày và giờ trong tương lai.' })
      return
    }
    setIsSaving(true)
    const next = bookings.map((booking) => booking.id === dialog.id
      ? { ...booking, date: newDate, time: `${newTime} - ${addThirtyMinutes(newTime)}`, status: 'PENDING' }
      : booking)
    persist(next)
    setDialog(null)
    setNewDate('')
    setNewTime('')
    setIsSaving(false)
    setNotice({ type: 'success', text: 'Đã gửi yêu cầu đổi lịch. Lịch mới đang chờ PT xác nhận.' })
  }

  const clearNotice = () => setNotice(null)

  return (
    <main className="fb-page">
      <div className="fb-shell">
        <header className="fb-page-header">
          <div>
            <p className="fb-eyebrow">MEMBER AREA <span>•</span> BOOKING</p>
            <h1>Lịch tập của tôi</h1>
            <p className="fb-subtitle">Theo dõi lịch hẹn và quản lý các buổi tập với huấn luyện viên.</p>
          </div>
          <div className="fb-header-mark" aria-hidden="true">✦</div>
        </header>

        {notice && <div className={`fb-alert fb-alert--${notice.type}`} role="status">
          <span>{notice.text}</span><button type="button" aria-label="Đóng thông báo" onClick={clearNotice}>×</button>
        </div>}
        {error && <div className="fb-alert fb-alert--error" role="alert"><span>{error}</span><button type="button" onClick={() => { setError(''); setIsLoading(true); try { setBookings(readBookings()) } catch { setBookings(SEED_BOOKINGS); setError('Không đọc được lịch tập đã lưu.') } finally { setIsLoading(false) } }}>Thử lại</button></div>}

        <section className="fb-booking-toolbar" aria-label="Lọc lịch tập">
          <div className="fb-tabs" role="tablist" aria-label="Trạng thái lịch tập">
            {TABS.map((tab) => <button key={tab.id} type="button" role="tab" aria-selected={activeTab === tab.id}
              className={`fb-tab ${activeTab === tab.id ? 'is-active' : ''}`} onClick={() => setActiveTab(tab.id)}>
              {tab.label}<span className="fb-tab-count">{counts[tab.id]}</span>
            </button>)}
          </div>
          <label className="fb-search"><span aria-hidden="true">⌕</span><span className="fb-sr-only">Tìm PT hoặc mã lịch</span>
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Tìm theo tên HLV hoặc mã lịch" />
          </label>
        </section>

        <section className="fb-booking-list" aria-live="polite">
          {isLoading ? <div className="fb-state"><span className="fb-spinner" /><h2>Đang tải lịch tập</h2><p>Vui lòng chờ trong giây lát.</p></div>
            : visibleBookings.length === 0 ? <div className="fb-state"><div className="fb-empty-icon" aria-hidden="true">▦</div>
              <h2>{query ? 'Không tìm thấy kết quả' : 'Chưa có lịch tập ở đây'}</h2>
              <p>{query ? 'Thử tên huấn luyện viên hoặc mã booking khác.' : 'Các lịch hẹn sẽ xuất hiện tại đây sau khi bạn đặt buổi tập.'}</p>
            </div>
              : visibleBookings.map((booking) => <article className="fb-booking-card" key={booking.id}>
                <div className="fb-date-tile"><span>{new Intl.DateTimeFormat('vi-VN', { month: 'short' }).format(new Date(`${booking.date}T00:00:00`))}</span><strong>{new Date(`${booking.date}T00:00:00`).getDate()}</strong><span>{booking.time.slice(0, 5)}</span></div>
                <div className="fb-booking-content">
                  <div className="fb-card-top"><span className="fb-booking-id">{booking.id}</span><StatusBadge status={booking.status} /></div>
                  <h2>HLV {booking.ptName}</h2>
                  <div className="fb-booking-meta"><span>◷ {formatDate(booking.date)}</span><span>◷ {booking.time}</span></div>
                  {booking.note && <p className="fb-booking-note">{booking.note}</p>}
                </div>
                {activeTab === 'upcoming' && <div className="fb-card-actions">
                  <button className="fb-button fb-button--secondary" type="button" onClick={() => { setDialog({ ...booking, kind: 'reschedule' }); setNewDate(booking.date); setNewTime(booking.time.slice(0, 5)) }}>Đổi lịch</button>
                  <button className="fb-button fb-button--danger" type="button" onClick={() => setDialog({ ...booking, kind: 'cancel' })}>Hủy lịch</button>
                </div>}
              </article>)}
        </section>
        <p className="fb-policy-note">Quy tắc demo: hủy trước giờ tập tối thiểu 2 giờ được hoàn lượt. Việc xử lý thực tế cần được xác nhận từ máy chủ.</p>
      </div>

      {dialog && <div className="fb-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !isSaving) setDialog(null) }}>
        <section className="fb-modal" role="dialog" aria-modal="true" aria-labelledby="fb-dialog-title">
          <button className="fb-modal-close" type="button" aria-label="Đóng" onClick={() => setDialog(null)}>×</button>
          {dialog.kind === 'cancel' ? <>
            <p className="fb-eyebrow">XÁC NHẬN HỦY</p><h2 id="fb-dialog-title">Hủy buổi tập này?</h2>
            <p className="fb-modal-copy">{dialog.ptName} · {formatDate(dialog.date)} · {dialog.time}</p>
            <div className={`fb-refund-box ${isRefundable(dialog) ? 'is-refund' : 'is-no-refund'}`}>
              {isRefundable(dialog) ? 'Bạn hủy trước ít nhất 2 giờ. Buổi tập sẽ được hoàn lại theo quy tắc demo.' : 'Thời điểm hủy còn dưới 2 giờ. Buổi tập sẽ không được hoàn theo quy tắc demo.'}
            </div>
            <div className="fb-modal-actions"><button className="fb-button fb-button--secondary" type="button" onClick={() => setDialog(null)}>Giữ lịch</button><button className="fb-button fb-button--danger-solid" type="button" disabled={isSaving} onClick={cancelBooking}>{isSaving ? 'Đang xử lý…' : 'Xác nhận hủy'}</button></div>
          </> : <>
            <p className="fb-eyebrow">YÊU CẦU ĐỔI LỊCH</p><h2 id="fb-dialog-title">Chọn ngày và giờ mới</h2><p className="fb-modal-copy">Lịch với {dialog.ptName} sẽ chuyển sang trạng thái chờ PT xác nhận.</p>
            <form className="fb-form" onSubmit={rescheduleBooking}>
              <label>Ngày mới<input type="date" required min={new Date().toISOString().slice(0, 10)} value={newDate} onChange={(event) => setNewDate(event.target.value)} /></label>
              <label>Giờ bắt đầu<input type="time" required value={newTime} onChange={(event) => setNewTime(event.target.value)} /></label>
              <div className="fb-modal-actions"><button className="fb-button fb-button--secondary" type="button" onClick={() => setDialog(null)}>Để sau</button><button className="fb-button fb-button--primary" type="submit" disabled={isSaving}>{isSaving ? 'Đang gửi…' : 'Gửi yêu cầu'}</button></div>
            </form>
          </>}
        </section>
      </div>}
    </main>
  )
}