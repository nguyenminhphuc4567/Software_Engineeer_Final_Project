import { useEffect, useState } from 'react'
import { api } from '../../services/http'
import { fmtDate, toDateTime } from '../../utils/datetime'

const REJECT_REASONS = ['Ốm đột xuất', 'Sự cố cá nhân', 'Trùng lịch công việc khác', 'Khác']

const STATUS = {
  PENDING: { label: 'Chờ xác nhận', cls: 'bg-amber-500/20 text-amber-400 border-amber-500/30' },
  CONFIRMED: {
    label: 'Đã xác nhận',
    cls: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
  },
  COMPLETED: { label: 'Đã hoàn thành', cls: 'bg-blue-500/20 text-blue-400 border-blue-500/30' },
  REJECTED: { label: 'Đã từ chối', cls: 'bg-rose-500/20 text-rose-400 border-rose-500/30' },
  CANCELLED: { label: 'Member đã hủy', cls: 'bg-slate-500/20 text-slate-300 border-slate-500/30' },
}

const tabOf = (b) =>
  b.status === 'PENDING' ? 'PENDING' : b.status === 'CONFIRMED' ? 'CONFIRMED' : 'HISTORY'
const hasEnded = (b) => toDateTime(b.date, b.end) <= new Date()

export default function PTBookings() {
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [tab, setTab] = useState('PENDING')
  const [modal, setModal] = useState(null) // { type: 'confirm' | 'reject', booking }
  const [message, setMessage] = useState('')
  const [reason, setReason] = useState('')
  const [reasonError, setReasonError] = useState('')
  const [toast, setToast] = useState(null)

  const refreshBookings = () =>
    api.ptBookings().then((rows) => {
      setBookings(rows || [])
      setLoadError('')
    })
  useEffect(() => {
    let active = true
    api
      .ptBookings()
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

  const showToast = (type, text) => {
    setToast({ type, text })
    setTimeout(() => setToast(null), 3000) // NFR-03
  }

  // BR-07: PT chỉ thấy booking của mình
  const mine = bookings
  const count = (t) => mine.filter((b) => tabOf(b) === t).length

  const list = mine
    .filter((b) => tabOf(b) === tab)
    .sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start))
  if (tab === 'HISTORY') list.reverse()

  const openModal = (type, booking) => {
    setModal({ type, booking })
    setMessage('')
    setReason('')
    setReasonError('')
  }

  const handleConfirm = async () => {
    try {
      await api.confirmBooking(modal.booking.id, { message })
      setModal(null)
      await refreshBookings().catch(() => {})
      showToast('success', 'Đã xác nhận booking. Member sẽ thấy trạng thái mới.')
    } catch (e) {
      showToast('error', e.message)
    }
  }

  const handleReject = () => {
    if (!reason) {
      setReasonError('Vui lòng chọn lý do từ chối') // FR-25
      return
    }
    api
      .rejectBooking(modal.booking.id, { reason })
      .then(async () => {
        setModal(null)
        await refreshBookings().catch(() => {})
        showToast('success', 'Đã từ chối booking. Lượt tập được hoàn lại cho Member.')
      })
      .catch((e) => showToast('error', e.message))
  }

  const handleComplete = (b) => {
    api
      .completeBooking(b.id)
      .then(async () => {
        await refreshBookings().catch(() => {})
        showToast('success', 'Đã đánh dấu buổi tập hoàn thành.')
      })
      .catch((e) => showToast('error', e.message))
  }

  return (
    <div className="page-container pt-page pt-bookings">
      <div className="page-header">
        <h2>Yêu cầu booking của tôi</h2>
        <p>Xác nhận hoặc từ chối các buổi tập mà Member đã đặt với bạn.</p>
      </div>
      {loadError && (
        <div
          role="alert"
          className="mb-4 p-3 rounded-xl bg-rose-950/80 border border-rose-800/80 text-rose-300 text-sm font-medium"
        >
          {loadError}
          <button
            className="underline ml-3"
            onClick={() => refreshBookings().catch((e) => setLoadError(e.message))}
          >
            Thử lại
          </button>
        </div>
      )}

      <div className="tabs">
        <button
          className={`tab-btn ${tab === 'PENDING' ? 'active' : ''}`}
          onClick={() => setTab('PENDING')}
        >
          Chờ xác nhận ({count('PENDING')})
        </button>
        <button
          className={`tab-btn ${tab === 'CONFIRMED' ? 'active' : ''}`}
          onClick={() => setTab('CONFIRMED')}
        >
          Đã xác nhận ({count('CONFIRMED')})
        </button>
        <button
          className={`tab-btn ${tab === 'HISTORY' ? 'active' : ''}`}
          onClick={() => setTab('HISTORY')}
        >
          Lịch sử ({count('HISTORY')})
        </button>
      </div>

      {loading ? (
        <div className="text-center py-16 bg-slate-900/50 rounded-2xl border border-slate-800 text-slate-400">
          Đang tải booking…
        </div>
      ) : list.length === 0 ? (
        <div className="text-center py-16 bg-slate-900/50 rounded-2xl border border-slate-800 text-slate-400">
          Không có booking nào trong mục này.
        </div>
      ) : (
        <div className="space-y-4">
          {list.map((b) => (
            <div
              key={b.id}
              className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-3">
                  <span className="text-sm font-mono text-slate-400">{b.code || b.id}</span>
                  <span
                    className={`px-3 py-1 text-sm font-semibold rounded-full border ${STATUS[b.status].cls}`}
                  >
                    {STATUS[b.status].label}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-white">Member: {b.memberName}</h3>
                <div className="text-sm text-slate-300 flex flex-wrap gap-x-4">
                  <span>
                    📅 Ngày: <strong>{fmtDate(b.date)}</strong>
                  </span>
                  <span>
                    ⏰ Giờ:{' '}
                    <strong className="text-emerald-400">
                      {b.start} - {b.end}
                    </strong>
                  </span>
                </div>
                {b.note && (
                  <p className="text-sm text-slate-400 italic">Ghi chú của Member: "{b.note}"</p>
                )}
                {b.status === 'REJECTED' && (
                  <p className="text-sm text-rose-400">Lý do từ chối: {b.rejectReason}</p>
                )}
                {b.ptMessage && (
                  <p className="text-sm text-emerald-400">Lời nhắn của bạn: "{b.ptMessage}"</p>
                )}
              </div>

              <div className="flex gap-3 justify-end">
                {b.status === 'PENDING' && (
                  <>
                    <button
                      onClick={() => openModal('reject', b)}
                      className="px-4 py-2 text-sm font-medium text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 rounded-xl transition"
                    >
                      Từ chối
                    </button>
                    <button className="btn-primary" onClick={() => openModal('confirm', b)}>
                      Xác nhận
                    </button>
                  </>
                )}
                {b.status === 'CONFIRMED' && (
                  <button
                    className="btn-secondary disabled:opacity-40 disabled:cursor-not-allowed"
                    disabled={!hasEnded(b)}
                    title={hasEnded(b) ? '' : 'Chỉ cập nhật sau khi buổi tập kết thúc (BR-15)'}
                    onClick={() => handleComplete(b)}
                  >
                    Đánh dấu hoàn thành
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {modal && (
        <div className="modal-overlay">
          <div className="modal-content">
            {modal.type === 'confirm' ? (
              <>
                <h3>Xác nhận booking {modal.booking.id}</h3>
                <p>
                  Member {modal.booking.memberName} - {fmtDate(modal.booking.date)},{' '}
                  {modal.booking.start} - {modal.booking.end}
                </p>
                <div className="form-group">
                  <label>Lời nhắn cho Member (tùy chọn)</label>
                  <textarea
                    rows={3}
                    placeholder="Ví dụ: Nhớ mang giày và khăn tập nhé!"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                  />
                </div>
                <div className="flex gap-3 justify-end">
                  <button className="btn-secondary" onClick={() => setModal(null)}>
                    Đóng
                  </button>
                  <button className="btn-primary" onClick={handleConfirm}>
                    Xác nhận booking
                  </button>
                </div>
              </>
            ) : (
              <>
                <h3>Từ chối booking {modal.booking.id}</h3>
                <p>Vui lòng chọn lý do. Lượt tập sẽ được hoàn lại cho Member.</p>
                <div className="form-group">
                  <label>
                    Lý do từ chối <span className="required">*</span>
                  </label>
                  <select
                    value={reason}
                    onChange={(e) => {
                      setReason(e.target.value)
                      setReasonError('')
                    }}
                  >
                    <option value="">-- Chọn lý do --</option>
                    {REJECT_REASONS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                  {reasonError && <p className="error-text">⚠️ {reasonError}</p>}
                </div>
                <div className="flex gap-3 justify-end">
                  <button className="btn-secondary" onClick={() => setModal(null)}>
                    Đóng
                  </button>
                  <button
                    onClick={handleReject}
                    className="px-5 py-2 text-sm font-semibold bg-rose-500 hover:bg-rose-400 text-white rounded-xl transition"
                  >
                    Từ chối booking
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {toast && (
        <div
          className={`fixed top-20 right-6 z-[1000] px-4 py-3 rounded-xl border text-sm shadow-xl ${
            toast.type === 'success'
              ? 'bg-emerald-950 border-emerald-700 text-emerald-300'
              : 'bg-rose-950 border-rose-700 text-rose-300'
          }`}
        >
          {toast.type === 'success' ? '✓' : '⚠️'} {toast.text}
        </div>
      )}
    </div>
  )
}
