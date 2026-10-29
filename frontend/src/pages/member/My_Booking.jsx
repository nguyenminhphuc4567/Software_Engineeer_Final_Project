import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAppData, CURRENT_MEMBER, CANCEL_LIMIT_HOURS } from '../../context/AppDataContext'
import { fmtDate } from '../../utils/datetime'

const STATUS = {
  PENDING: { label: 'Chờ HLV xác nhận', cls: 'bg-amber-500/20 text-amber-400 border-amber-500/30' },
  CONFIRMED: { label: 'Đã xác nhận', cls: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' },
  COMPLETED: { label: 'Đã hoàn thành', cls: 'bg-blue-500/20 text-blue-400 border-blue-500/30' },
  CANCELLED: { label: 'Đã hủy', cls: 'bg-slate-500/20 text-slate-300 border-slate-500/30' },
  REJECTED: { label: 'HLV từ chối', cls: 'bg-rose-500/20 text-rose-400 border-rose-500/30' },
}

const tabOf = (b) =>
  b.status === 'PENDING' || b.status === 'CONFIRMED'
    ? 'UPCOMING'
    : b.status === 'COMPLETED'
    ? 'COMPLETED'
    : 'CANCELLED' // CANCELLED và REJECTED nằm chung tab "Đã hủy"

export default function MyBooking() {
  const { bookings, cancelBooking, getCancelInfo } = useAppData()
  const [tab, setTab] = useState('UPCOMING')
  const [search, setSearch] = useState('')
  const [target, setTarget] = useState(null) // booking đang xác nhận hủy
  const [toast, setToast] = useState(null)

  const showToast = (type, text) => {
    setToast({ type, text })
    setTimeout(() => setToast(null), 3000)
  }

  const mine = bookings.filter((b) => b.memberId === CURRENT_MEMBER.id)
  const count = (t) => mine.filter((b) => tabOf(b) === t).length

  const list = mine
    .filter((b) => tabOf(b) === tab && b.ptName.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start))
  if (tab !== 'UPCOMING') list.reverse()

  const handleCancel = () => {
    const res = cancelBooking(target.id)
    setTarget(null)
    if (!res.ok) showToast('error', res.message)
    else showToast('success', res.refunded ? 'Hủy lịch thành công. Đã hoàn lại 1 lượt PT.' : 'Hủy lịch thành công. Lượt PT không được hoàn lại.')
  }

  const info = target ? getCancelInfo(target) : null

  return (
    <div className="page-container">
      <div className="page-header">
        <h2>Lịch tập của tôi</h2>
        <p>Theo dõi trạng thái xác nhận của HLV và hủy lịch theo quy định.</p>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-4">
        <div className="tabs" style={{ marginBottom: 0 }}>
          <button className={`tab-btn ${tab === 'UPCOMING' ? 'active' : ''}`} onClick={() => setTab('UPCOMING')}>
            Sắp tới ({count('UPCOMING')})
          </button>
          <button className={`tab-btn ${tab === 'COMPLETED' ? 'active' : ''}`} onClick={() => setTab('COMPLETED')}>
            Đã hoàn thành ({count('COMPLETED')})
          </button>
          <button className={`tab-btn ${tab === 'CANCELLED' ? 'active' : ''}`} onClick={() => setTab('CANCELLED')}>
            Đã hủy ({count('CANCELLED')})
          </button>
        </div>
        <input
          type="text"
          placeholder="🔍 Lọc theo tên HLV..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ maxWidth: '280px' }}
        />
      </div>

      {list.length === 0 ? (
        <div className="text-center py-16 bg-slate-900/50 rounded-2xl border border-slate-800 text-slate-400">
          <p>Không có lịch tập nào trong mục này.</p>
          {tab === 'UPCOMING' && (
            <Link to="/booking" className="btn-primary no-underline mt-4">Đặt lịch ngay</Link>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {list.map((b) => {
            const canCancel = getCancelInfo(b).canCancel
            return (
              <div
                key={b.id}
                className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-4">
                  <img src={b.ptAvatar} alt={b.ptName} className="w-16 h-16 rounded-xl object-cover flex-shrink-0" />
                  <div className="space-y-1">
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-mono text-slate-400">{b.id}</span>
                      <span className={`px-3 py-1 text-xs font-semibold rounded-full border ${STATUS[b.status].cls}`}>
                        {STATUS[b.status].label}
                      </span>
                    </div>
                    <h3 className="text-lg font-bold text-white">HLV {b.ptName}</h3>
                    <div className="text-sm text-slate-300 flex flex-wrap gap-x-4">
                      <span>📅 <strong>{fmtDate(b.date)}</strong></span>
                      <span>⏰ <strong className="text-emerald-400">{b.start} - {b.end}</strong></span>
                    </div>
                    {b.note && <p className="text-xs text-slate-400 italic">Ghi chú của bạn: "{b.note}"</p>}
                    {b.message && <p className="text-xs text-emerald-400">Lời nhắn từ HLV: "{b.message}"</p>}
                    {b.status === 'REJECTED' && (
                      <p className="text-xs text-rose-400">Lý do từ chối: {b.rejectReason}. Lượt PT đã được hoàn lại.</p>
                    )}
                    {b.status === 'CANCELLED' && (
                      <p className="text-xs text-slate-400">{b.refunded ? 'Đã hoàn lại 1 lượt PT.' : 'Hủy sát giờ nên không hoàn lượt.'}</p>
                    )}
                  </div>
                </div>

                {tab === 'UPCOMING' && (
                  <button
                    onClick={() => setTarget(b)}
                    disabled={!canCancel}
                    title={canCancel ? '' : 'Không thể tự hủy lúc này, vui lòng liên hệ Staff'}
                    className="px-4 py-2 text-sm font-medium text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 rounded-xl transition disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    Hủy lịch
                  </button>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* Pop-up xác nhận hủy kèm chính sách hoàn lượt (FR-22) */}
      {target && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3>Hủy lịch {target.id}?</h3>
            <p>
              HLV {target.ptName} - {fmtDate(target.date)}, {target.start} - {target.end}
            </p>
            <div
              className={`p-3 rounded-xl text-xs mb-5 border ${
                info.refund
                  ? 'bg-emerald-950/60 border-emerald-800 text-emerald-300'
                  : 'bg-amber-950/60 border-amber-800 text-amber-300'
              }`}
            >
              {info.refund
                ? `Bạn hủy trước giờ tập từ ${CANCEL_LIMIT_HOURS} tiếng nên sẽ được hoàn lại 1 lượt PT.`
                : `Còn dưới ${CANCEL_LIMIT_HOURS} tiếng nữa là đến giờ tập. Hủy lúc này sẽ KHÔNG được hoàn lại lượt PT.`}
            </div>
            <div className="flex gap-3 justify-end">
              <button className="btn-secondary" onClick={() => setTarget(null)}>Giữ lại lịch</button>
              <button
                onClick={handleCancel}
                className="px-5 py-2 text-sm font-semibold bg-rose-500 hover:bg-rose-400 text-white rounded-xl transition"
              >
                Xác nhận hủy
              </button>
            </div>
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