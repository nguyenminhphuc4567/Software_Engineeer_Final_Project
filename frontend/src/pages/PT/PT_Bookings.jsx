import { useState } from 'react'

const REJECT_REASONS = ['Ốm đột xuất', 'Sự cố cá nhân', 'Trùng lịch công việc khác', 'Khác']

// Dữ liệu giả. Trạng thái dùng đúng tên trong SRS: PENDING, CONFIRMED, REJECTED, COMPLETED
const initialBookings = [
  { id: 'BK-20261030-001', memberName: 'Nguyễn Văn A', date: '2026-10-30', start: '09:00', end: '09:30', note: 'Tập trung cơ vai, đang đau nhẹ khớp gối', status: 'PENDING' },
  { id: 'BK-20261030-002', memberName: 'Trần Thị B', date: '2026-10-30', start: '14:00', end: '14:30', note: '', status: 'PENDING' },
  { id: 'BK-20261029-003', memberName: 'Lê Minh C', date: '2026-10-29', start: '10:00', end: '10:30', note: 'Cardio giảm cân', status: 'CONFIRMED' },
  { id: 'BK-20261027-004', memberName: 'Phạm Quốc D', date: '2026-10-27', start: '08:00', end: '08:30', note: 'Bài ngực và tay sau', status: 'CONFIRMED' },
  { id: 'BK-20261020-005', memberName: 'Nguyễn Văn A', date: '2026-10-20', start: '08:30', end: '09:00', note: '', status: 'COMPLETED' },
  { id: 'BK-20261018-006', memberName: 'Hoàng Thị E', date: '2026-10-18', start: '15:00', end: '15:30', note: '', status: 'REJECTED', rejectReason: 'Ốm đột xuất' },
]

const STATUS = {
  PENDING: { label: 'Chờ xác nhận', cls: 'bg-amber-500/20 text-amber-400 border-amber-500/30' },
  CONFIRMED: { label: 'Đã xác nhận', cls: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' },
  COMPLETED: { label: 'Đã hoàn thành', cls: 'bg-blue-500/20 text-blue-400 border-blue-500/30' },
  REJECTED: { label: 'Đã từ chối', cls: 'bg-rose-500/20 text-rose-400 border-rose-500/30' },
  CANCELLED: { label: 'Đã hủy', cls: 'bg-slate-500/20 text-slate-300 border-slate-500/30' },
}

const fmtDate = (s) => s.split('-').reverse().join('/')
const hasEnded = (b) => new Date(`${b.date}T${b.end}:00`) <= new Date()
const tabOf = (b) => (b.status === 'PENDING' ? 'PENDING' : b.status === 'CONFIRMED' ? 'CONFIRMED' : 'HISTORY')

export default function PTBookings() {
  const [bookings, setBookings] = useState(initialBookings)
  const [tab, setTab] = useState('PENDING')
  const [modal, setModal] = useState(null) // { type: 'confirm' | 'reject', booking }
  const [message, setMessage] = useState('')
  const [reason, setReason] = useState('')
  const [reasonError, setReasonError] = useState('')
  const [toast, setToast] = useState('')

  const showToast = (text) => {
    setToast(text)
    setTimeout(() => setToast(''), 3000) // NFR-03: toast 3 giây
  }

  const updateBooking = (id, patch) =>
    setBookings((prev) => prev.map((b) => (b.id === id ? { ...b, ...patch } : b)))

  const openModal = (type, booking) => {
    setModal({ type, booking })
    setMessage('')
    setReason('')
    setReasonError('')
  }

  const handleConfirm = () => {
    updateBooking(modal.booking.id, { status: 'CONFIRMED', message })
    setModal(null)
    showToast('Đã xác nhận booking. Member sẽ nhận được thông báo.')
  }

  const handleReject = () => {
    if (!reason) {
      setReasonError('Vui lòng chọn lý do từ chối') // FR-25: bắt buộc có lý do
      return
    }
    updateBooking(modal.booking.id, { status: 'REJECTED', rejectReason: reason })
    setModal(null)
    showToast('Đã từ chối booking. Lượt tập được hoàn lại cho Member.')
  }

  const handleComplete = (b) => {
    updateBooking(b.id, { status: 'COMPLETED' })
    showToast('Đã đánh dấu buổi tập hoàn thành.')
  }

  const list = bookings
    .filter((b) => tabOf(b) === tab)
    .sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start))
  if (tab === 'HISTORY') list.reverse()

  const count = (t) => bookings.filter((b) => tabOf(b) === t).length

  return (
    <div className="page-container">
      <div className="page-header">
        <h2>Yêu cầu booking của tôi</h2>
        <p>Xác nhận hoặc từ chối các buổi tập mà Member đã đặt với bạn.</p>
      </div>

      <div className="tabs">
        <button className={`tab-btn ${tab === 'PENDING' ? 'active' : ''}`} onClick={() => setTab('PENDING')}>
          Chờ xác nhận ({count('PENDING')})
        </button>
        <button className={`tab-btn ${tab === 'CONFIRMED' ? 'active' : ''}`} onClick={() => setTab('CONFIRMED')}>
          Đã xác nhận ({count('CONFIRMED')})
        </button>
        <button className={`tab-btn ${tab === 'HISTORY' ? 'active' : ''}`} onClick={() => setTab('HISTORY')}>
          Lịch sử ({count('HISTORY')})
        </button>
      </div>

      {list.length === 0 ? (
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
                  <span className="text-xs font-mono text-slate-400">{b.id}</span>
                  <span className={`px-3 py-1 text-xs font-semibold rounded-full border ${STATUS[b.status].cls}`}>
                    {STATUS[b.status].label}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-white">Member: {b.memberName}</h3>
                <div className="text-sm text-slate-300 flex flex-wrap gap-x-4">
                  <span>📅 Ngày: <strong>{fmtDate(b.date)}</strong></span>
                  <span>⏰ Giờ: <strong className="text-emerald-400">{b.start} - {b.end}</strong></span>
                </div>
                {b.note && <p className="text-xs text-slate-400 italic">Ghi chú của Member: "{b.note}"</p>}
                {b.status === 'REJECTED' && (
                  <p className="text-xs text-rose-400">Lý do từ chối: {b.rejectReason}</p>
                )}
                {b.message && <p className="text-xs text-emerald-400">Lời nhắn của bạn: "{b.message}"</p>}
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

      {/* Modal xác nhận / từ chối */}
      {modal && (
        <div className="modal-overlay">
          <div className="modal-content">
            {modal.type === 'confirm' ? (
              <>
                <h3>Xác nhận booking {modal.booking.id}</h3>
                <p>
                  Member {modal.booking.memberName} - {fmtDate(modal.booking.date)}, {modal.booking.start} -{' '}
                  {modal.booking.end}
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
                  <button className="btn-secondary" onClick={() => setModal(null)}>Đóng</button>
                  <button className="btn-primary" onClick={handleConfirm}>Xác nhận booking</button>
                </div>
              </>
            ) : (
              <>
                <h3>Từ chối booking {modal.booking.id}</h3>
                <p>Vui lòng chọn lý do. Lượt tập sẽ được hoàn lại cho Member.</p>
                <div className="form-group">
                  <label>Lý do từ chối <span className="required">*</span></label>
                  <select
                    value={reason}
                    onChange={(e) => {
                      setReason(e.target.value)
                      setReasonError('')
                    }}
                  >
                    <option value="">-- Chọn lý do --</option>
                    {REJECT_REASONS.map((r) => (
                      <option key={r} value={r}>{r}</option>
                    ))}
                  </select>
                  {reasonError && <p className="error-text">⚠️ {reasonError}</p>}
                </div>
                <div className="flex gap-3 justify-end">
                  <button className="btn-secondary" onClick={() => setModal(null)}>Đóng</button>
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
        <div className="fixed top-20 right-6 z-[1000] px-4 py-3 rounded-xl bg-emerald-950 border border-emerald-700 text-emerald-300 text-sm shadow-xl">
          ✓ {toast}
        </div>
      )}
    </div>
  )
}