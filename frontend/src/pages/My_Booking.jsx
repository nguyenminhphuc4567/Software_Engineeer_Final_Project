import { useState } from 'react'

const initialBookings = [
  {
    id: 'BK-20261028-101',
    ptName: 'Nguyễn Chí Nguyên',
    date: '2026-10-28',
    time: '09:00 - 09:30',
    status: 'CONFIRMED',
    hoursUntilSession: 18, // >= 2h -> Được hoàn 1 lượt
  },
  {
    id: 'BK-20261028-089',
    ptName: 'Lê Hoàng Yến',
    date: '2026-10-28',
    time: '14:00 - 14:30',
    status: 'PENDING',
    hoursUntilSession: 1.5, // < 2h -> Không được hoàn lượt
  },
  {
    id: 'BK-20261025-045',
    ptName: 'Trần Quốc Bảo',
    date: '2026-10-25',
    time: '16:00 - 16:30',
    status: 'COMPLETED',
    hoursUntilSession: 0,
  },
]

export default function MyBooking() {
  const [activeTab, setActiveTab] = useState('UPCOMING')
  const [bookings, setBookings] = useState(initialBookings)
  const [cancelModalItem, setCancelModalItem] = useState(null)
  const [toastMessage, setToastMessage] = useState(null)

  const filtered = bookings.filter((b) => {
    if (activeTab === 'UPCOMING') return b.status === 'CONFIRMED' || b.status === 'PENDING'
    if (activeTab === 'COMPLETED') return b.status === 'COMPLETED'
    if (activeTab === 'CANCELLED') return b.status === 'CANCELLED'
    return true
  })

  // FR-22 & BR-14: Xử lý quy định hoàn lượt
  const handleConfirmCancel = () => {
    if (!cancelModalItem) return

    setBookings((prev) =>
      prev.map((item) =>
        item.id === cancelModalItem.id ? { ...item, status: 'CANCELLED' } : item
      )
    )

    if (cancelModalItem.hoursUntilSession >= 2) {
      setToastMessage({
        type: 'success',
        text: `Đã hủy booking ${cancelModalItem.id}. Do bạn hủy trước giờ tập > 2 tiếng, bạn đã được hoàn lại 1 lượt tập vào gói! (BR-14)`,
      })
    } else {
      setToastMessage({
        type: 'warning',
        text: `Đã hủy booking ${cancelModalItem.id}. Do bạn hủy sát giờ tập (< 2 tiếng), lượt tập KHÔNG được hoàn lại theo quy tắc BR-14.`,
      })
    }

    setCancelModalItem(null)
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 py-10 px-4 sm:px-6">
      <div className="max-w-4xl mx-auto space-y-6">
        
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Lịch tập của tôi (My Bookings)
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Theo dõi trạng thái lịch hẹn, lịch sử tập luyện và quy định hủy lịch (FR-21, FR-22)
          </p>
        </div>

        {/* Toast thông báo */}
        {toastMessage && (
          <div
            className={`p-4 rounded-xl text-xs flex justify-between items-center border ${
              toastMessage.type === 'success'
                ? 'bg-emerald-950/80 border-emerald-800 text-emerald-300'
                : 'bg-amber-950/80 border-amber-800 text-amber-300'
            }`}
          >
            <span>{toastMessage.type === 'success' ? '✓' : '⚠️'} {toastMessage.text}</span>
            <button onClick={() => setToastMessage(null)} className="font-bold text-sm">✕</button>
          </div>
        )}

        {/* Tabs phân loại FR-21 */}
        <div className="flex gap-2 bg-slate-900 p-1.5 rounded-2xl border border-slate-800 max-w-md">
          {[
            { key: 'UPCOMING', label: 'Sắp tới' },
            { key: 'COMPLETED', label: 'Đã hoàn thành' },
            { key: 'CANCELLED', label: 'Đã hủy' },
          ].map((tab) => {
            const count = bookings.filter((b) => {
              if (tab.key === 'UPCOMING') return b.status === 'CONFIRMED' || b.status === 'PENDING'
              return b.status === tab.key
            }).length

            return (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`flex-1 py-2 rounded-xl text-xs font-semibold transition ${
                  activeTab === tab.key
                    ? 'bg-emerald-500 text-slate-950 shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {tab.label} ({count})
              </button>
            )
          })}
        </div>

        {/* Danh sách Bookings */}
        <div className="space-y-3">
          {filtered.length === 0 ? (
            <div className="text-center py-12 bg-slate-900 border border-slate-800 rounded-2xl text-slate-500 text-xs">
              Không có lịch tập nào trong mục này.
            </div>
          ) : (
            filtered.map((b) => (
              <div
                key={b.id}
                className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-lg"
              >
                <div>
                  <div className="flex items-center gap-3 mb-1.5">
                    <span className="font-mono font-bold text-xs text-emerald-400">{b.id}</span>
                    <span
                      className={`px-2.5 py-0.5 rounded text-[10px] font-bold ${
                        b.status === 'CONFIRMED'
                          ? 'bg-emerald-500/20 text-emerald-400'
                          : b.status === 'PENDING'
                          ? 'bg-amber-500/20 text-amber-400'
                          : b.status === 'COMPLETED'
                          ? 'bg-blue-500/20 text-blue-400'
                          : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {b.status}
                    </span>
                  </div>
                  <div className="text-xs text-slate-300">
                    HLV: <strong className="text-white">{b.ptName}</strong> | Ngày:{' '}
                    <strong className="text-white">{b.date}</strong> ({b.time})
                  </div>
                </div>

                {(b.status === 'CONFIRMED' || b.status === 'PENDING') && (
                  <button
                    onClick={() => setCancelModalItem(b)}
                    className="self-start sm:self-center px-4 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-400 text-xs font-semibold transition"
                  >
                    Hủy lịch tập
                  </button>
                )}
              </div>
            ))
          )}
        </div>

        {/* Modal xác nhận hủy và tính toán BR-14 */}
        {cancelModalItem && (
          <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 max-w-md w-full shadow-2xl">
              <h3 className="text-base font-bold text-white">Xác nhận hủy buổi tập</h3>
              <p className="text-xs text-slate-400 mt-1 mb-4">
                Mã: <strong>{cancelModalItem.id}</strong> với HLV <strong>{cancelModalItem.ptName}</strong>
              </p>

              <div
                className={`p-3.5 rounded-xl border text-xs mb-5 ${
                  cancelModalItem.hoursUntilSession >= 2
                    ? 'bg-emerald-950/40 border-emerald-800 text-emerald-300'
                    : 'bg-amber-950/40 border-amber-800 text-amber-300'
                }`}
              >
                {cancelModalItem.hoursUntilSession >= 2 ? (
                  <span>
                    ✓ Thời gian còn lại &gt; 2 tiếng ({cancelModalItem.hoursUntilSession}h). Bạn sẽ được{' '}
                    <strong>hoàn trả 1 lượt tập</strong> vào gói membership theo quy định BR-14.
                  </span>
                ) : (
                  <span>
                    ⚠️ Cảnh báo: Buổi tập diễn ra trong ít hơn 2 tiếng ({cancelModalItem.hoursUntilSession}h).
                    Theo quy định <strong>BR-14</strong>, lượt tập sẽ <strong>KHÔNG được hoàn lại</strong>.
                  </span>
                )}
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => setCancelModalItem(null)}
                  className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
                >
                  Quay lại
                </button>
                <button
                  onClick={handleConfirmCancel}
                  className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold shadow-lg shadow-rose-600/20"
                >
                  Xác nhận hủy lịch
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  )
}
