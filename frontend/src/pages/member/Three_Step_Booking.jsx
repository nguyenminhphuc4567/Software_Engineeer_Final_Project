import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { mockPTs } from '../../data/mockPTs'

function Three_Step_Booking() {
  const location = useLocation()
  const navigate = useNavigate()

  const [step, setStep] = useState(1)
  const [selectedPtId, setSelectedPtId] = useState(location.state?.selectedPtId || 1)
  const [selectedDate, setSelectedDate] = useState('2026-10-22')
  const [selectedSlot, setSelectedSlot] = useState(null)
  const [note, setNote] = useState('')
  const [policyAgreed, setPolicyAgreed] = useState(false)
  const [bookingSuccess, setBookingSuccess] = useState(null)

  // Khung giờ 30 phút theo FR-17 với mã màu FR-14
  // status: 'AVAILABLE' (Xanh), 'MY_BOOKING' (Vàng), 'BUSY' (Đỏ)
  const slots = [
    { time: '08:00 - 08:30', status: 'AVAILABLE' },
    { time: '08:30 - 09:00', status: 'AVAILABLE' },
    { time: '09:00 - 09:30', status: 'MY_BOOKING' },
    { time: '09:30 - 10:00', status: 'BUSY' },
    { time: '10:00 - 10:30', status: 'AVAILABLE' },
    { time: '10:30 - 11:00', status: 'AVAILABLE' },
    { time: '14:00 - 14:30', status: 'AVAILABLE' },
    { time: '14:30 - 15:00', status: 'BUSY' },
    { time: '15:00 - 15:30', status: 'AVAILABLE' },
    { time: '15:30 - 16:00', status: 'AVAILABLE' },
  ]

  const currentPt = mockPTs.find((p) => p.id === Number(selectedPtId)) || mockPTs[0]

  const handleConfirmBooking = () => {
    if (!policyAgreed) {
      alert('Vui lòng đồng ý với chính sách hủy lịch trước khi xác nhận!')
      return
    }

    // FR-20: Sinh mã Booking ID dạng BK-YYYYMMDD-NNN
    const dateFormatted = selectedDate.replace(/-/g, '')
    const randomNum = Math.floor(100 + Math.random() * 900)
    const bookingId = `BK-${dateFormatted}-${randomNum}`

    setBookingSuccess({
      id: bookingId,
      pt: currentPt.name,
      date: selectedDate,
      time: selectedSlot.time,
    })
  }

  return (
    <div className="page-container" style={{ maxWidth: '800px' }}>
      <div className="page-header">
        <h2>Đặt lịch Huấn luyện viên (PT Booking)</h2>
        <p>Quy trình đặt lịch 3 bước chuẩn xác và thuận tiện</p>
      </div>

      {/* NFR-05: Thanh tiến trình 3 bước */}
      <div className="wizard-progress">
        <div className={`wizard-step ${step >= 1 ? 'active' : ''} ${step > 1 ? 'completed' : ''}`}>
          <div className="step-circle">{step > 1 ? '✓' : '1'}</div>
          <span>1. Chọn HLV (PT)</span>
        </div>
        <div className={`wizard-step ${step >= 2 ? 'active' : ''} ${step > 2 ? 'completed' : ''}`}>
          <div className="step-circle">{step > 2 ? '✓' : '2'}</div>
          <span>2. Chọn Ngày & Giờ</span>
        </div>
        <div className={`wizard-step ${step === 3 ? 'active' : ''}`}>
          <div className="step-circle">3</div>
          <span>3. Xác nhận đặt lịch</span>
        </div>
      </div>

      {/* BƯỚC 1: Chọn Huấn luyện viên */}
      {step === 1 && (
        <div>
          <h3>Bước 1: Chọn Huấn luyện viên phù hợp</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {mockPTs.map((pt) => (
              <div
                key={pt.id}
                onClick={() => setSelectedPtId(pt.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '16px',
                  padding: '16px',
                  borderRadius: '8px',
                  border: selectedPtId === pt.id ? '2px solid #2e7d32' : '1px solid #cbd5e1',
                  background: selectedPtId === pt.id ? '#f0fdf4' : '#fff',
                  cursor: 'pointer',
                }}
              >
                <img src={pt.avatar} alt={pt.name} style={{ width: '60px', height: '60px', borderRadius: '50%', objectFit: 'cover' }} />
                <div style={{ flex: 1 }}>
                  <h4 style={{ margin: '0 0 4px 0' }}>{pt.name}</h4>
                  <div style={{ fontSize: '12px', color: '#64748b' }}>
                    Chuyên môn: {pt.specialties.join(', ')} | Kinh nghiệm: {pt.experience} năm
                  </div>
                </div>
                <div style={{ fontWeight: 700, color: '#f59e0b' }}>★ {pt.rating}</div>
              </div>
            ))}
          </div>

          <div style={{ marginTop: '24px', textAlign: 'right' }}>
            <button className="btn-primary" onClick={() => setStep(2)}>
              Tiếp tục: Chọn lịch tập →
            </button>
          </div>
        </div>
      )}

      {/* BƯỚC 2: Chọn Ngày & Giờ theo Calendar FR-14 */}
      {step === 2 && (
        <div>
          <h3>Bước 2: Chọn Ngày & Khung giờ tập với {currentPt.name}</h3>

          <div className="form-group" style={{ marginBottom: '16px', maxWidth: '240px' }}>
            <label>Chọn ngày tập:</label>
            <input
              type="date"
              value={selectedDate}
              min="2026-10-21"
              onChange={(e) => setSelectedDate(e.target.value)}
            />
          </div>

          {/* FR-14: Mã màu khung giờ */}
          <div className="slot-legend">
            <div className="legend-item">
              <div className="legend-color" style={{ background: '#22c55e' }}></div>
              <span>Còn trống (Xanh lá)</span>
            </div>
            <div className="legend-item">
              <div className="legend-color" style={{ background: '#eab308' }}></div>
              <span>Lịch của bạn (Vàng)</span>
            </div>
            <div className="legend-item">
              <div className="legend-color" style={{ background: '#ef4444' }}></div>
              <span>Đã bận (Đỏ)</span>
            </div>
          </div>

          <div className="slots-grid">
            {slots.map((s, index) => {
              const isSelected = selectedSlot?.time === s.time
              if (s.status === 'AVAILABLE') {
                return (
                  <button
                    key={index}
                    className={`slot-btn slot-available ${isSelected ? 'selected' : ''}`}
                    onClick={() => setSelectedSlot(s)}
                  >
                    {s.time}
                  </button>
                )
              }
              if (s.status === 'MY_BOOKING') {
                return (
                  <button key={index} className="slot-btn slot-my-booking" disabled>
                    {s.time} <br /><small>(Đã đặt)</small>
                  </button>
                )
              }
              return (
                <button key={index} className="slot-btn slot-busy" disabled>
                  {s.time} <br /><small>(Bận)</small>
                </button>
              )
            })}
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '24px' }}>
            <button className="btn-secondary" onClick={() => setStep(1)}>
              ← Quay lại chọn PT
            </button>
            <button
              className="btn-primary"
              disabled={!selectedSlot}
              onClick={() => {
                if (!selectedSlot) alert('Vui lòng chọn một khung giờ khả dụng!')
                else setStep(3)
              }}
            >
              Tiếp tục: Xác nhận thông tin →
            </button>
          </div>
        </div>
      )}

      {/* BƯỚC 3: Xác nhận & Trừ lượt FR-19, FR-20, BR-14 */}
      {step === 3 && (
        <div>
          <h3>Bước 3: Xác nhận thông tin đặt lịch</h3>
          <div style={{ background: '#fff', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #e2e8f0', paddingBottom: '12px' }}>
              <span>Huấn luyện viên:</span>
              <strong>{currentPt.name}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0', borderBottom: '1px solid #e2e8f0' }}>
              <span>Ngày tập:</span>
              <strong>{selectedDate}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0', borderBottom: '1px solid #e2e8f0' }}>
              <span>Khung giờ:</span>
              <strong>{selectedSlot?.time} (30 phút)</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0', borderBottom: '1px solid #e2e8f0', color: '#16a34a' }}>
              <span>Gói tập áp dụng:</span>
              <strong>Trừ 1 buổi (Còn 8 buổi)</strong>
            </div>

            <div className="form-group" style={{ marginTop: '16px' }}>
              <label>Ghi chú cho HLV (Tùy chọn):</label>
              <textarea
                rows={3}
                placeholder="Ví dụ: Tập trung cơ vai, đang đau nhẹ khớp gối..."
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>

            <div style={{ marginTop: '16px', background: '#f8fafc', padding: '12px', borderRadius: '6px' }}>
              <label style={{ display: 'flex', gap: '8px', fontSize: '13px', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={policyAgreed}
                  onChange={(e) => setPolicyAgreed(e.target.checked)}
                />
                <span>
                  Tôi đồng ý với chính sách hủy lịch: <strong>Hủy trước 2 tiếng được hoàn lượt tập</strong>, hủy sát giờ (&lt;2h) sẽ không hoàn lượt (BR-14).
                </span>
              </label>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '24px' }}>
            <button className="btn-secondary" onClick={() => setStep(2)}>
              ← Đổi giờ tập
            </button>
            <button className="btn-primary" onClick={handleConfirmBooking}>
              Xác nhận Đặt lịch (Confirm)
            </button>
          </div>
        </div>
      )}

      {/* Popup thông báo thành công */}
      {bookingSuccess && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '48px', color: '#16a34a' }}>✓</div>
            <h3>Đặt lịch thành công!</h3>
            <p>Mã đặt lịch của bạn: <strong>{bookingSuccess.id}</strong></p>
            <p style={{ fontSize: '13px', color: '#64748b' }}>
              Buổi tập với HLV <strong>{bookingSuccess.pt}</strong> vào lúc{' '}
              <strong>{bookingSuccess.time} - {bookingSuccess.date}</strong>. Hệ thống đã gửi email xác nhận.
            </p>
            <button
              className="btn-primary"
              style={{ width: '100%', marginTop: '16px' }}
              onClick={() => navigate('/my-bookings')}
            >
              Xem danh sách lịch tập của tôi
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default Three_Step_Booking
