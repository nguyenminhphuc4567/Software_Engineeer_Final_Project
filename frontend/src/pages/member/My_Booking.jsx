import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import '../../styles/fithub-improvements.css'
import { useMembership } from '../../context/MembershipContext'
import { api } from '../../services/http'
import { fmtDate, toDateStr } from '../../utils/datetime'

const TABS = [
  { id: 'upcoming', label: 'Sắp tới' },
  { id: 'completed', label: 'Hoàn thành' },
  { id: 'history', label: 'Lịch sử' },
]
const STATUS = {
  PENDING: ['Chờ xác nhận', 'pending'],
  CONFIRMED: ['Đã xác nhận', 'confirmed'],
  COMPLETED: ['Hoàn thành', 'completed'],
  CANCELLED: ['Đã hủy', 'cancelled'],
  REJECTED: ['Đã từ chối', 'cancelled'],
}

export default function My_Booking() {
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const { refresh: refreshMembership } = useMembership()
  const [activeTab, setActiveTab] = useState('upcoming')
  const [query, setQuery] = useState('')
  const [dialog, setDialog] = useState(null)
  const [notice, setNotice] = useState(null)
  const today = toDateStr(new Date())

  const refreshBookings = () =>
    api.bookings().then((rows) => {
      setBookings(rows || [])
      setLoadError('')
    })
  useEffect(() => {
    let active = true
    api
      .bookings()
      .then((rows) => {
        if (active) setBookings(rows || [])
      })
      .catch((e) => {
        if (active) setLoadError(e.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const counts = useMemo(
    () => ({
      upcoming: bookings.filter(
        (b) => ['PENDING', 'CONFIRMED'].includes(b.status) && b.date >= today,
      ).length,
      completed: bookings.filter((b) => b.status === 'COMPLETED').length,
      history: bookings.filter(
        (b) =>
          ['CANCELLED', 'REJECTED'].includes(b.status) ||
          (['PENDING', 'CONFIRMED'].includes(b.status) && b.date < today),
      ).length,
    }),
    [bookings, today],
  )
  const visible = bookings
    .filter((b) => {
      const matchTab =
        activeTab === 'upcoming'
          ? ['PENDING', 'CONFIRMED'].includes(b.status) && b.date >= today
          : activeTab === 'completed'
            ? b.status === 'COMPLETED'
            : ['CANCELLED', 'REJECTED'].includes(b.status) ||
              (['PENDING', 'CONFIRMED'].includes(b.status) && b.date < today)
      return (
        matchTab &&
        (!query.trim() ||
          `${b.ptName} ${b.code || b.id}`
            .toLocaleLowerCase('vi')
            .includes(query.trim().toLocaleLowerCase('vi')))
      )
    })
    .sort((a, b) => `${a.date}${a.start}`.localeCompare(`${b.date}${b.start}`))

  const getCancelInfo = (booking) => {
    const hoursLeft = (new Date(`${booking.date}T${booking.start}:00+07:00`) - new Date()) / 3600000
    return { refund: hoursLeft >= 2, canCancel: hoursLeft > 0 }
  }

  const confirmCancel = async () => {
    try {
      const result = await api.cancelBooking(dialog.id)
      setDialog(null)
      setNotice({
        type: 'success',
        text:
          result.refundedSessions > 0
            ? 'Đã hủy lịch và hoàn lại một buổi tập.'
            : 'Đã hủy lịch. Buổi tập này không được hoàn lại theo thời hạn hủy.',
      })
      await Promise.all([refreshBookings().catch(() => {}), refreshMembership().catch(() => {})])
    } catch (e) {
      setDialog(null)
      setNotice({ type: 'error', text: e.message })
      if (e.status === 409) refreshBookings().catch(() => {})
    }
  }

  return (
    <main className="fb-page">
      <div className="fb-shell">
        <header className="fb-page-header">
          <div>
            <p className="fb-eyebrow">
              MEMBER AREA <span>•</span> BOOKING
            </p>
            <h1>Lịch tập của tôi</h1>
            <p className="fb-subtitle">
              Theo dõi lịch hẹn và quản lý các buổi tập với huấn luyện viên.
            </p>
          </div>
          <div className="fb-header-mark" aria-hidden="true">
            ◷
          </div>
        </header>
        {notice && (
          <div className={`fb-alert fb-alert--${notice.type}`} role="status">
            <span>{notice.text}</span>
            <button type="button" onClick={() => setNotice(null)} aria-label="Đóng">
              ×
            </button>
          </div>
        )}
        <section className="fb-booking-toolbar" aria-label="Lọc lịch tập">
          <div className="fb-tabs" role="tablist" aria-label="Trạng thái lịch tập">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                className={`fb-tab ${activeTab === tab.id ? 'is-active' : ''}`}
                onClick={() => setActiveTab(tab.id)}
              >
                {tab.label}
                <span className="fb-tab-count">{counts[tab.id]}</span>
              </button>
            ))}
          </div>
          <label className="fb-search">
            <span aria-hidden="true">⌕</span>
            <span className="fb-sr-only">Tìm PT hoặc mã lịch</span>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm theo tên HLV hoặc mã lịch"
            />
          </label>
        </section>
        {loadError && (
          <div className="fb-alert fb-alert--error" role="alert">
            {loadError}
            <button
              type="button"
              onClick={() => refreshBookings().catch((e) => setLoadError(e.message))}
            >
              Thử lại
            </button>
          </div>
        )}
        <section className="fb-booking-list" aria-live="polite">
          {loading ? (
            <div className="fb-state">
              <p>Đang tải lịch tập…</p>
            </div>
          ) : visible.length === 0 ? (
            <div className="fb-state">
              <div className="fb-empty-icon" aria-hidden="true">
                ▦
              </div>
              <h2>{query ? 'Không tìm thấy kết quả' : 'Chưa có lịch tập ở đây'}</h2>
              <p>
                {query
                  ? 'Thử tên huấn luyện viên hoặc mã booking khác.'
                  : 'Các lịch hẹn sẽ xuất hiện tại đây sau khi bạn đặt buổi tập.'}
              </p>
              {activeTab === 'upcoming' && !query && (
                <Link className="fb-button fb-button--primary fb-empty-cta" to="/booking">
                  Tìm lịch tập
                </Link>
              )}
            </div>
          ) : (
            visible.map((booking) => {
              const [label, tone] = STATUS[booking.status] || STATUS.PENDING
              const canCancel =
                ['PENDING', 'CONFIRMED'].includes(booking.status) &&
                booking.date >= today &&
                getCancelInfo(booking).canCancel
              return (
                <article className="fb-booking-card" key={booking.id}>
                  <div className="fb-date-tile">
                    <span>
                      {new Intl.DateTimeFormat('vi-VN', { month: 'short' }).format(
                        new Date(`${booking.date}T00:00:00`),
                      )}
                    </span>
                    <strong>{new Date(`${booking.date}T00:00:00`).getDate()}</strong>
                    <span>{booking.start}</span>
                  </div>
                  <div className="fb-booking-content">
                    <div className="fb-card-top">
                      <span className="fb-booking-id">{booking.code || booking.id}</span>
                      <span className={`fb-status fb-status--${tone}`}>
                        <span aria-hidden="true">●</span>
                        {label}
                      </span>
                    </div>
                    <h2>HLV {booking.ptName}</h2>
                    <div className="fb-booking-meta">
                      <span>◷ {fmtDate(booking.date)}</span>
                      <span>
                        ◷ {booking.start} – {booking.end}
                      </span>
                    </div>
                    {booking.note && <p className="fb-booking-note">{booking.note}</p>}
                    {booking.ptMessage && (
                      <p className="fb-booking-note">Lời nhắn của HLV: {booking.ptMessage}</p>
                    )}
                    {booking.rejectReason && (
                      <p className="fb-booking-note">Lý do: {booking.rejectReason}</p>
                    )}
                  </div>
                  {canCancel && (
                    <div className="fb-card-actions">
                      <button
                        className="fb-button fb-button--danger"
                        type="button"
                        onClick={() => setDialog(booking)}
                      >
                        Hủy lịch
                      </button>
                    </div>
                  )}
                </article>
              )
            })
          )}
        </section>
        <p className="fb-policy-note">
          Hủy trước giờ tập ít nhất 2 tiếng sẽ được hoàn buổi tập theo quy định.
        </p>
      </div>
      {dialog && (
        <div
          className="fb-modal-backdrop"
          role="presentation"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setDialog(null)
          }}
        >
          <section
            className="fb-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="fb-dialog-title"
          >
            <button
              className="fb-modal-close"
              type="button"
              aria-label="Đóng"
              onClick={() => setDialog(null)}
            >
              ×
            </button>
            <p className="fb-eyebrow">XÁC NHẬN HỦY</p>
            <h2 id="fb-dialog-title">Hủy buổi tập này?</h2>
            <p className="fb-modal-copy">
              {dialog.ptName} · {fmtDate(dialog.date)} · {dialog.start} – {dialog.end}
            </p>
            <div
              className={`fb-refund-box ${getCancelInfo(dialog).refund ? 'is-refund' : 'is-no-refund'}`}
            >
              {getCancelInfo(dialog).refund
                ? 'Bạn sẽ được hoàn lại một buổi tập.'
                : 'Buổi tập này sẽ không được hoàn lại do hủy sát giờ.'}
            </div>
            <div className="fb-modal-actions">
              <button
                className="fb-button fb-button--secondary"
                type="button"
                onClick={() => setDialog(null)}
              >
                Giữ lịch
              </button>
              <button
                className="fb-button fb-button--danger-solid"
                type="button"
                onClick={confirmCancel}
              >
                Xác nhận hủy
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  )
}
