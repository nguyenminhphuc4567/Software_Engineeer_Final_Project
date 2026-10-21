import { useState } from 'react'

const initialBookings = [
  {
    id: 'BK-20261022-101',
    ptName: 'Nguyễn Văn Hùng',
    date: '2026-10-22',
    time: '09:00 - 09:30',
    status: 'CONFIRMED', // PENDING, CONFIRMED, COMPLETED, CANCELLED
    hoursUntilSession: 18, // >= 2h -> được hoàn lượt
  },
  {
    id: 'BK-20261021-089',
    ptName: 'Lê Hoàng Yến',
    date: '2026-10-21',
    time: '20:00 - 20:30',
    status: 'PENDING',
    hoursUntilSession: 1.5, // < 2h -> không được hoàn lượt
  },
  {
    id: 'BK-20261015-045',
    ptName: 'Trần Quốc Bảo',
    date: '2026-10-15',
    time: '14:00 - 14:30',
    status: 'COMPLETED',
    hoursUntilSession: 0,
  },
]

function My_Booking() {
  const [activeTab, setActiveTab] = useState('UPCOMING')
  const [bookings, setBookings] = useState(initialBookings)
  const [cancelModalItem, setCancelModalItem] = useState(null)

  const filteredBookings = bookings.filter((b) => {
    if (activeTab === 'UPCOMING') return b.status === 'CONFIRMED' || b.status === 'PENDING'
    if (activeTab === 'COMPLETED') return b.status === 'COMPLETED'
    if (activeTab === 'CANCELLED') return b.status === 'CANCELLED'
    return true
  })

  // FR-22 & BR-14: Xử lý hủy booking và tính toán hoàn lượt
  const handleConfirmCancel = () => {
    if (!cancelModalItem) return

    setBookings((prev) =>
      prev.map((item) =>
        item.id === cancelModalItem.id ? { ...item, status: 'CANCELLED' } : item
      )
    )

    if (cancelModalItem.hoursUntilSession >= 2) {
      alert(`Đã hủy booking ${cancelModalItem.id}. Bạn đã hủy trước 2 tiếng nên đã được hoàn lại 1 lượt tập vào gói!`)
    } else {
      alert(`Đã hủy booking ${cancelModalItem.id}. Do bạn hủy sát giờ tập (< 2 tiếng), lượt tập sẽ KHÔNG được hoàn lại theo quy định BR-14.`)
    }

    setCancelModalItem(null)
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <h2>Lịch tập của tôi (My Bookings)</h2>
        <p>Quản lý các buổi tập đã đặt, kiểm tra trạng thái và lịch sử tập luyện</p>
      </div>

      {/* FR-21: Phân loại theo Sắp tới / Đã hoàn thành / Đã hủy */}
      <div className="tabs">
        <button
          className={`tab-btn ${activeTab === 'UPCOMING' ? 'active' : ''}`}
          onClick={() => setActiveTab('UPCOMING')}
        >
          Sắp tới ({bookings.filter(b => b.status === 'CONFIRMED' || b.status === 'PENDING').length})
        </button>
        <button
          className={`tab-btn ${activeTab === 'COMPLETED' ? 'active' : ''}`}
          onClick={() => setActiveTab('COMPLETED')}
        >
          Đã hoàn thành ({bookings.filter(b => b.status === 'COMPLETED').length})
        </button>
        <button
          className={`tab-btn ${activeTab === 'CANCELLED' ? 'active' : ''}`}
          onClick={() => setActiveTab('CANCELLED')}
        >
          Đã hủy ({bookings.filter(b => b.status === 'CANCELLED').length})
        </button>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {filteredBookings.length === 0 ? (
          <p style={{ color: '#94a3b8', textAlign: 'center', padding: '32px' }}>
            Không có lịch tập nào trong mục này.
          </p>
        ) : (
          filteredBookings.map((b) => (
            <div
              key={b.id}
              style={{
                background: '#fff',
                border: '1px solid #e2e8f0',
                borderRadius: '8px',
                padding: '16px 20px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '12px',
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                  <strong>{b.id}</strong>
                  <span
                    style={{
                      fontSize: '11px',
                      padding: '2px 8px',
                      borderRadius: '4px',
                      fontWeight: 700,
                      background:
                        b.status === 'CONFIRMED'
                          ? '#dcfce7'
                          : b.status === 'PENDING'
                          ? '#fef9c3'
                          : b.status === 'COMPLETED'
                          ? '#e0f2fe'
                          : '#f1f5f9',
                      color:
                        b.status === 'CONFIRMED'
                          ? '#15803d'
                          : b.status === 'PENDING'
                          ? '#a16207'
                          : b.status === 'COMPLETED'
                          ? '#0369a1'
                          : '#64748b',
                    }}
                  >
                    {b.status}
                  </span>
                </div>
                <div style={{ color: '#334155', fontSize: '13px' }}>
                  HLV: <strong>{b.ptName}</strong> | Ngày: <strong>{b.date}</strong> ({b.time})
                </div>
              </div>

              {(b.status === 'CONFIRMED' || b.status === 'PENDING') && (
                <button
                  style={{
                    background: '#fee2e2',
                    color: '#dc2626',
                    border: '1px solid #fca5a5',
                    borderRadius: '6px',
                    padding: '6px 14px',
                    cursor: 'pointer',
                    fontSize: '13px',
                    fontWeight: 600,
                  }}
                  onClick={() => setCancelModalItem(b)}
                >
                  Hủy lịch
                </button>
              )}
            </div>
          ))
        )}
      </div>

      {/* Pop-up xác nhận hủy theo FR-22 & BR-14 */}
      {cancelModalItem && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3>Xác nhận hủy buổi tập</h3>
            <p>
              Bạn có chắc chắn muốn hủy lịch tập <strong>{cancelModalItem.id}</strong> với HLV{' '}
              <strong>{cancelModalItem.ptName}</strong>?
            </p>

            <div
              style={{
                padding: '12px',
                borderRadius: '6px',
                background: cancelModalItem.hoursUntilSession >= 2 ? '#ecfdf5' : '#fffbeb',
                border: `1px solid ${cancelModalItem.hoursUntilSession >= 2 ? '#a7f3d0' : '#fde68a'}`,
                fontSize: '13px',
                marginBottom: '16px',
              }}
            >
              {cancelModalItem.hoursUntilSession >= 2 ? (
                <span style={{ color: '#047857' }}>
                  ✓ Thời gian còn lại &gt; 2 tiếng. Bạn sẽ được <strong>hoàn trả 1 lượt tập</strong> vào gói membership.
                </span>
              ) : (
                <span style={{ color: '#b45309' }}>
                  ⚠️ Cảnh báo: Buổi tập diễn ra trong ít hơn 2 tiếng. Theo quy định <strong>BR-14</strong>, lượt tập sẽ <strong>KHÔNG được hoàn lại</strong>.
                </span>
              )}
            </div>

            <div style={{ display: 'flex', gap: '10px' }}>
              <button className="btn-secondary" style={{ flex: 1 }} onClick={() => setCancelModalItem(null)}>
                Quay lại
              </button>
              <button
                className="btn-primary"
                style={{ flex: 1, background: '#dc2626' }}
                onClick={handleConfirmCancel}
              >
                Tiếp tục hủy
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default My_Booking
