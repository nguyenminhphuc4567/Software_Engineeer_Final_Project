import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useMembership } from '../../context/MembershipContext'
import { api } from '../../services/http'
import PtImage from '../../components/PtImage'
import DatePickerPopup from '../../components/DatePickerPopup'
import { toDateStr, fmtDate } from '../../utils/datetime'

const EMPTY_MEMBERSHIP = { status: 'NONE', remainingSessions: 0, endDate: '', totalSessions: 0 }
const mapPt = (pt) => ({ ...pt, name: pt.fullName, experience: pt.experienceYears })

export default function ThreeStepBooking() {
  const location = useLocation()
  const navigate = useNavigate()
  const { membership: loadedMembership, loading: membershipLoading, refresh: refreshMembership } = useMembership()
  const membership = loadedMembership || EMPTY_MEMBERSHIP

  const today = toDateStr(new Date())
  const [step, setStep] = useState(location.state?.selectedPtId ? 2 : 1)
  const [selectedPtId, setSelectedPtId] = useState(Number(location.state?.selectedPtId) || 0)
  const [selectedDate, setSelectedDate] = useState(today)
  const [selectedTime, setSelectedTime] = useState(null)
  const [note, setNote] = useState('')
  const [policyAgreed, setPolicyAgreed] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(null)
  const [pts, setPts] = useState([])
  const [scheduleRows, setScheduleRows] = useState([])
  const [bookings, setBookings] = useState([])
  const [loadingPts, setLoadingPts] = useState(true)
  const [loadingSlots, setLoadingSlots] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    Promise.all([api.pts({ page: 0, size: 50 }, controller.signal), api.bookings()])
      .then(([trainers, myBookings]) => {
        const list = (trainers || []).map(mapPt)
        setPts(list)
        setBookings(myBookings || [])
        if (!selectedPtId && list.length) setSelectedPtId(list[0].id)
      })
      .catch((e) => { if (e.name !== 'AbortError') setError(e.message) })
      .finally(() => { if (!controller.signal.aborted) setLoadingPts(false) })
    return () => controller.abort()
  }, [])

  useEffect(() => {
    if (!selectedPtId) return undefined
    const controller = new AbortController()
    setLoadingSlots(true)
    api.ptSchedules(selectedPtId, selectedDate, selectedDate, controller.signal)
      .then((rows) => { setScheduleRows(rows || []); setSelectedTime(null) })
      .catch((e) => { if (e.name !== 'AbortError') setError(e.message) })
      .finally(() => { if (!controller.signal.aborted) setLoadingSlots(false) })
    return () => controller.abort()
  }, [selectedPtId, selectedDate])

  const currentPt = pts.find((p) => p.id === selectedPtId) || pts[0]

  // BR-12 và UC-12 AF-3: gói phải còn hiệu lực và còn lượt
  const canBook = membership.bookable === true

  const slots = useMemo(() => scheduleRows.map((slot) => ({
    ...slot,
    time: slot.start,
    status: bookings.some((booking) => ['PENDING', 'CONFIRMED'].includes(booking.status)
      && booking.date === slot.date && booking.start === slot.start) ? 'MY_BOOKING' : slot.status,
  })), [scheduleRows, bookings])
  const selectedSlot = scheduleRows.find((slot) => slot.start === selectedTime && slot.status === 'AVAILABLE')
  const availableCount = slots.filter((slot) => slot.status === 'AVAILABLE').length
  const hasAvailable = availableCount > 0
  const morning = slots.filter((slot) => Number(slot.time.split(':')[0]) < 12)
  const afternoon = slots.filter((slot) => Number(slot.time.split(':')[0]) >= 12)

  if (membershipLoading || loadingPts) {
    return <div className="page-container pt-page pt-booking-flow"><div className="page-header"><h2>Đặt lịch Huấn luyện viên (PT Booking)</h2></div><p>Đang tải dữ liệu đặt lịch…</p></div>
  }
  if (!currentPt) {
    return <div className="page-container pt-page pt-booking-flow"><div className="page-header"><h2>Đặt lịch Huấn luyện viên (PT Booking)</h2></div><div role="alert" className="fb-alert fb-alert--error">{error || 'Hiện chưa có huấn luyện viên khả dụng.'}</div></div>
  }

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

  const handleConfirm = async () => {
    if (submitting) return
    if (!policyAgreed) {
      setError('Vui lòng đồng ý với chính sách hủy lịch trước khi xác nhận.')
      return
    }
    if (loadingSlots) {
      setError('Lịch khung giờ vẫn đang tải. Vui lòng đợi một chút rồi thử lại.')
      return
    }
    if (!selectedSlot) {
      setError('Khung giờ đã chọn không còn khả dụng. Hãy quay lại và chọn một khung giờ đang trống.')
      setStep(2)
      return
    }
    if (!membership.id) {
      setError('Không tìm thấy gói hội viên đang hoạt động. Hãy tải lại thông tin gói rồi thử lại.')
      return
    }
    setSubmitting(true)
    try {
      const booking = await api.createBooking({ scheduleId: selectedSlot.id, ptId: currentPt.id, membershipId: membership.id, note })
      setError('')
      setSuccess(booking)
      await Promise.all([
        refreshMembership().catch(() => {}),
        api.bookings().then((rows) => setBookings(rows || [])).catch(() => {}),
      ])
    } catch (e) {
      setError(e.status ? `Backend từ chối đặt lịch (HTTP ${e.status}): ${e.message}` : e.message)
      setSelectedTime(null)
      setStep(2)
      api.ptSchedules(selectedPtId, selectedDate, selectedDate).then((rows) => setScheduleRows(rows || [])).catch(() => {})
      api.bookings().then((rows) => setBookings(rows || [])).catch(() => {})
    } finally {
      setSubmitting(false)
    }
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
          {s.time} - {s.end}
        </button>
      )
    if (s.status === 'MY_BOOKING')
      return (
        <button key={s.time} className="slot-btn slot-my-booking" disabled>
          {s.time} - {s.end}<br /><small>(Bạn đã đặt)</small>
        </button>
      )
    return (
      <button key={s.time} className="slot-btn slot-busy" disabled>
          {s.time} - {s.end}<br /><small>{s.status === 'PAST' ? '(Đã qua)' : '(Bận)'}</small>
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
            {pts.map((pt) => (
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
                <PtImage src={pt.avatar} alt={pt.name} className="w-14 h-14 rounded-xl object-cover" />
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
            <PtImage src={currentPt.avatar} alt="" className="h-12 w-12 rounded-xl object-cover" />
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

          {loadingSlots && <p className="text-xs text-slate-400">Đang tải khung giờ…</p>}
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
                  Đã chọn: <strong className="text-emerald-400">{selectedTime} - {selectedSlot?.end}</strong>, {fmtDate(selectedDate)}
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
              <strong className="text-white">{selectedTime} - {selectedSlot?.end} (30 phút)</strong>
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
            <button className="btn-primary disabled:opacity-40 disabled:cursor-not-allowed" onClick={handleConfirm} disabled={submitting}>
              {submitting ? 'Đang gửi booking lên máy chủ…' : 'Xác nhận đặt lịch'}
            </button>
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
              Mã đặt lịch: <strong className="text-white">{success.code || success.id}</strong>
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
