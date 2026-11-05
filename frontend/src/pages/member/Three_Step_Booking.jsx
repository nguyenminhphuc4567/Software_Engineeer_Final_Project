import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { mockPTs } from '../../data/mockPTs'
import { useAppData } from '../../context/AppDataContext'
import DatePickerPopup from '../../components/DatePickerPopup'
import { TIMES, toDateStr, slotEnd, isPast, fmtDate } from '../../utils/datetime'

export default function ThreeStepBooking() {
  const location = useLocation()
  const navigate = useNavigate()
  const { membership, getSlotStatus, memberHasBookingAt, createBooking } = useAppData()

  const today = toDateStr(new Date())
  const [step, setStep] = useState(location.state?.selectedPtId ? 2 : 1)
  const [selectedPtId, setSelectedPtId] = useState(Number(location.state?.selectedPtId) || mockPTs[0].id)
  const [selectedDate, setSelectedDate] = useState(today)
  const [selectedTime, setSelectedTime] = useState(null)
  const [note, setNote] = useState('')
  const [policyAgreed, setPolicyAgreed] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(null)

  const currentPt = mockPTs.find((p) => p.id === selectedPtId) || mockPTs[0]

  // BR-12 và UC-12 AF-3: gói phải còn hiệu lực và còn lượt
  const canBook =
    membership.status === 'ACTIVE' && membership.remainingSessions > 0 && membership.endDate >= today

  if (!canBook) {
    return (
      <div className="page-container pt-page pt-booking-flow">
        <div className="page-header">
          <h2>Đặt lịch Huấn luyện viên (PT Booking)</h2>
        </div>
        <div className="p-5 rounded-2xl bg-amber-950/60 border border-amber-800/70 text-amber-200 text-sm">
          ⚠️ Gói tập của bạn đã hết hạn hoặc hết lượt PT nên chưa thể đặt lịch.
          <div className="mt-4">
            <Link to="/plans" className="btn-primary no-underline">Mua / gia hạn gói tập →</Link>
          </div>
        </div>
      </div>
    )
  }

  // Trạng thái từng khung giờ (FR-14): AVAILABLE xanh, MY_BOOKING vàng, BUSY đỏ, PAST đã qua
  const slots = TIMES.map((time) => {
    let status = 'BUSY'
    if (isPast(selectedDate, time)) status = 'PAST'
    else if (memberHasBookingAt(selectedDate, time)) status = 'MY_BOOKING'
    else if (getSlotStatus(currentPt.id, selectedDate, time) === 'OPEN') status = 'AVAILABLE'
    return { time, status }
  })
  const availableCount = slots.filter((s) => s.status === 'AVAILABLE').length
  const hasAvailable = availableCount > 0
  const morning = slots.filter((s) => Number(s.time.split(':')[0]) < 12)
  const afternoon = slots.filter((s) => Number(s.time.split(':')[0]) >= 12)

  const handleConfirm = () => {
    if (!policyAgreed) {
      setError('Vui lòng đồng ý với chính sách hủy lịch trước khi xác nhận.')
      return
    }
    const result = createBooking({ ptId: currentPt.id, date: selectedDate, start: selectedTime, note })
    if (!result.ok) {
      setError(result.message)
      // Slot bị chiếm / đã qua / trùng giờ: quay lại bước 2 để chọn lại (UC-12 AF-1)
      if (['SLOT_TAKEN', 'SLOT_UNAVAILABLE', 'TIME_CONFLICT'].includes(result.code)) {
        setSelectedTime(null)
        setStep(2)
      }
      return
    }
    setError('')
    setSuccess(result.booking)
  }

  const renderSlot = (s) => {
    if (s.status === 'AVAILABLE')
      return (
        <button
          key={s.time}
          className={`slot-btn ${selectedTime === s.time ? 'selected' : ''}`}
          onClick={() => {
            setSelectedTime(s.time)
            setError('')
          }}
        >
          {s.time} - {slotEnd(s.time)}
        </button>
      )
    if (s.status === 'MY_BOOKING')
      return (
        <button key={s.time} className="slot-btn slot-my-booking" disabled>
          {s.time} - {slotEnd(s.time)}<br /><small>(Bạn đã đặt)</small>
        </button>
      )
    return (
      <button key={s.time} className="slot-btn slot-busy" disabled>
        {s.time} - {slotEnd(s.time)}<br /><small>{s.status === 'PAST' ? '(Đã qua)' : '(Bận)'}</small>
      </button>
    )
  }

  return (
    <div className="page-container pt-page pt-booking-flow">
      <div className="page-header">
        <h2>Đặt lịch Huấn luyện viên (PT Booking)</h2>
        <p>Quy trình đặt lịch 3 bước. Bạn còn {membership.remainingSessions} lượt PT trong gói.</p>
      </div>

      {/* NFR-05: Thanh tiến trình 3 bước */}
      <div className="wizard-progress">
        <div className={`wizard-step ${step === 1 ? 'active' : ''} ${step > 1 ? 'completed' : ''}`}>
          <div className="step-circle">{step > 1 ? '✓' : '1'}</div>
          <span>Chọn HLV</span>
        </div>
        <div className={`wizard-step ${step === 2 ? 'active' : ''} ${step > 2 ? 'completed' : ''}`}>
          <div className="step-circle">{step > 2 ? '✓' : '2'}</div>
          <span>Chọn ngày & giờ</span>
        </div>
        <div className={`wizard-step ${step === 3 ? 'active' : ''}`}>
          <div className="step-circle">3</div>
          <span>Xác nhận</span>
        </div>
      </div>

      {error && (
        <div className="mb-4 p-3 rounded-xl bg-rose-950/80 border border-rose-800/80 text-rose-300 text-xs font-medium">
          ⚠️ {error}
        </div>
      )}

      {/* BƯỚC 1 */}
      {step === 1 && (
        <div>
          <h3 className="text-base font-bold text-white mb-3">Bước 1: Chọn Huấn luyện viên</h3>
          <div className="space-y-3">
            {mockPTs.map((pt) => (
              <div
                key={pt.id}
                onClick={() => {
                  setSelectedPtId(pt.id)
                  setSelectedTime(null)
                }}
                className={`flex items-center gap-4 p-4 rounded-2xl border cursor-pointer transition ${
                  selectedPtId === pt.id
                    ? 'border-emerald-500 bg-emerald-500/10'
                    : 'border-slate-800 bg-slate-900 hover:border-slate-700'
                }`}
              >
                <img src={pt.avatar} alt={pt.name} className="w-14 h-14 rounded-xl object-cover" />
                <div className="flex-1">
                  <h4 className="font-bold text-white">{pt.name}</h4>
                  <div className="text-xs text-slate-400">
                    {pt.specialties.join(', ')} | Kinh nghiệm: {pt.experience} năm
                  </div>
                </div>
                <div className="font-bold text-amber-400">★ {pt.rating}</div>
              </div>
            ))}
          </div>
          <div className="mt-6 text-right">
            <button className="btn-primary" onClick={() => setStep(2)}>Tiếp tục: Chọn lịch tập →</button>
          </div>
        </div>
      )}

      {/* BƯỚC 2 */}
      {step === 2 && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 sm:p-6">
          <div className="mb-5 flex items-center gap-3">
            <img src={currentPt.avatar} alt="" className="h-12 w-12 rounded-xl object-cover" />
            <div>
              <h3 className="text-base font-bold text-white">Bước 2: Chọn ngày và khung giờ</h3>
              <p className="text-xs text-slate-400">Huấn luyện viên {currentPt.name}</p>
            </div>
          </div>

          {/* Popup lịch chọn ngày */}
          <DatePickerPopup
            value={selectedDate}
            min={today}
            onChange={(date) => {
              setSelectedDate(date || today)
              setSelectedTime(null)
              setError('')
            }}
          />

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <div className="slot-legend" style={{ marginBottom: 0 }}>
              <div className="legend-item"><div className="legend-color" style={{ background: 'var(--brand-500)' }}></div><span>Còn trống</span></div>
              <div className="legend-item"><div className="legend-color" style={{ background: '#eab308' }}></div><span>Lịch của bạn</span></div>
              <div className="legend-item"><div className="legend-color" style={{ background: '#ef4444' }}></div><span>Bận / đã qua</span></div>
            </div>
            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${hasAvailable ? 'bg-emerald-500/15 text-emerald-300' : 'bg-amber-500/15 text-amber-300'}`}>
              {hasAvailable ? `Còn ${availableCount} khung giờ trống` : 'Hết khung giờ trống'}
            </span>
          </div>

          <p className="mt-4 text-xs font-bold tracking-wider text-slate-500">BUỔI SÁNG</p>
          <div className="slots-grid" style={{ marginTop: 8, marginBottom: 12 }}>{morning.map(renderSlot)}</div>
          <p className="text-xs font-bold tracking-wider text-slate-500">BUỔI CHIỀU</p>
          <div className="slots-grid" style={{ marginTop: 8, marginBottom: 12 }}>{afternoon.map(renderSlot)}</div>

          {!hasAvailable && (
            <p className="text-xs text-amber-300 mb-4">Ngày này HLV không còn khung giờ trống, hãy chọn ngày khác.</p>
          )}

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-5">
            <button className="btn-secondary" onClick={() => setStep(1)}>← Quay lại chọn PT</button>
            <div className="flex items-center gap-4">
              {selectedTime && (
                <span className="text-xs text-slate-300">
                  Đã chọn: <strong className="text-emerald-400">{selectedTime} - {slotEnd(selectedTime)}</strong>, {fmtDate(selectedDate)}
                </span>
              )}
              <button
                className="btn-primary disabled:opacity-40 disabled:cursor-not-allowed"
                disabled={!selectedTime}
                onClick={() => {
                  setError('')
                  setStep(3)
                }}
              >
                Tiếp tục: Xác nhận →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* BƯỚC 3 */}
      {step === 3 && (
        <div>
          <h3 className="text-base font-bold text-white mb-3">Bước 3: Xác nhận thông tin đặt lịch</h3>
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 text-sm">
            <div className="flex justify-between py-3 border-b border-slate-800">
              <span className="text-slate-400">Huấn luyện viên</span>
              <strong className="text-white">{currentPt.name}</strong>
            </div>
            <div className="flex justify-between py-3 border-b border-slate-800">
              <span className="text-slate-400">Ngày tập</span>
              <strong className="text-white">{fmtDate(selectedDate)}</strong>
            </div>
            <div className="flex justify-between py-3 border-b border-slate-800">
              <span className="text-slate-400">Khung giờ</span>
              <strong className="text-white">{selectedTime} - {slotEnd(selectedTime)} (30 phút)</strong>
            </div>
            <div className="flex justify-between py-3 border-b border-slate-800">
              <span className="text-slate-400">Gói tập áp dụng</span>
              <strong className="text-emerald-400">
                Trừ 1 buổi (còn {membership.remainingSessions - 1} buổi)
              </strong>
            </div>

            <div className="form-group mt-4">
              <label>Ghi chú cho HLV (tùy chọn)</label>
              <textarea
                rows={3}
                placeholder="Ví dụ: Tập trung cơ vai, đang đau nhẹ khớp gối..."
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>

            <label className="flex gap-2 text-xs text-slate-300 cursor-pointer bg-slate-950 p-3 rounded-xl border border-slate-800">
              <input
                type="checkbox"
                style={{ width: 'auto' }}
                checked={policyAgreed}
                onChange={(e) => setPolicyAgreed(e.target.checked)}
              />
              <span>
                Tôi đồng ý với chính sách hủy lịch: <strong>hủy trước giờ tập từ 2 tiếng được hoàn lượt</strong>; hủy sát giờ
                (dưới 2 tiếng) vẫn hủy được nhưng <strong>không hoàn lượt</strong>.
              </span>
            </label>
          </div>

          <div className="flex justify-between mt-6">
            <button className="btn-secondary" onClick={() => setStep(2)}>← Đổi giờ tập</button>
            <button className="btn-primary" onClick={handleConfirm}>Xác nhận đặt lịch</button>
          </div>
        </div>
      )}

      {/* Popup thành công */}
      {success && (
        <div className="modal-overlay">
          <div className="modal-content text-center">
            <div className="text-5xl text-emerald-400">✓</div>
            <h3>Đặt lịch thành công!</h3>
            <p>
              Mã đặt lịch: <strong className="text-white">{success.id}</strong>
              <br />
              Buổi tập với HLV <strong className="text-white">{success.ptName}</strong> lúc{' '}
              <strong className="text-white">{success.start} - {success.end}, {fmtDate(success.date)}</strong>.
              <br />
              Trạng thái: <strong className="text-amber-400">Chờ HLV xác nhận</strong>.
            </p>
            <button className="btn-primary w-full" onClick={() => navigate('/my-bookings')}>
              Xem lịch tập của tôi
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
