import { Fragment, useState } from 'react'
import { useAppData, CURRENT_PT_ID } from '../../context/AppDataContext'
import { TIMES, pad, toDateStr, addDays, getMonday, isPast, fmtDate } from '../../utils/datetime'

const DAY_NAMES = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']

const CELL = {
  OPEN: { label: 'Trống', cls: 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/25' },
  BLOCKED: { label: 'Bận', cls: 'bg-rose-500/10 border-rose-500/30 text-rose-400/80 hover:bg-rose-500/20' },
  BOOKED: { label: 'Đã đặt', cls: 'bg-amber-500/15 border-amber-500/40 text-amber-300 cursor-not-allowed' },
}

export default function PTSchedule() {
  const { getSlotStatus, findActiveBooking, saveSchedule } = useAppData()
  const [weekStart, setWeekStart] = useState(getMonday(new Date()))
  const [draft, setDraft] = useState({}) // thay đổi chưa lưu: { 'YYYY-MM-DD_HH:MM': 'OPEN' | 'BLOCKED' }
  const [warning, setWarning] = useState('')
  const [toast, setToast] = useState('')

  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i))
  const todayStr = toDateStr(new Date())
  const dirty = Object.keys(draft).length > 0

  const statusOf = (date, time) => {
    const base = getSlotStatus(CURRENT_PT_ID, date, time)
    if (base === 'BOOKED') return 'BOOKED'
    return draft[`${date}_${time}`] ?? base
  }

  const toggleSlot = (date, time) => {
    const current = statusOf(date, time)
    if (current === 'BOOKED') {
      // UC-15 AF-1
      setWarning(
        `Khung giờ ${time} ngày ${fmtDate(date)} đã có Member đặt lịch. Bạn cần liên hệ Admin/Staff để hỗ trợ hủy/đổi lịch trước khi đóng slot.`
      )
      return
    }
    setWarning('')
    const target = current === 'OPEN' ? 'BLOCKED' : 'OPEN'
    const base = getSlotStatus(CURRENT_PT_ID, date, time)
    setDraft((prev) => {
      const next = { ...prev }
      if (target === base) delete next[`${date}_${time}`]
      else next[`${date}_${time}`] = target
      return next
    })
  }

  // Mở hết / nghỉ cả ngày (bỏ qua slot đã qua và slot đã có người đặt)
  const setWholeDay = (date, target) => {
    const hasBooked = TIMES.some((t) => !isPast(date, t) && getSlotStatus(CURRENT_PT_ID, date, t) === 'BOOKED')
    setDraft((prev) => {
      const next = { ...prev }
      TIMES.forEach((t) => {
        if (isPast(date, t)) return
        const base = getSlotStatus(CURRENT_PT_ID, date, t)
        if (base === 'BOOKED') return
        if (target === base) delete next[`${date}_${t}`]
        else next[`${date}_${t}`] = target
      })
      return next
    })
    setWarning(
      hasBooked
        ? 'Một số khung giờ đã có Member đặt nên được giữ nguyên. Hãy liên hệ Staff để xử lý các lịch này.'
        : ''
    )
  }

  const handleSave = () => {
    const res = saveSchedule(draft)
    if (!res.ok) {
      setWarning(res.message)
      return
    }
    setDraft({})
    setWarning('')
    setToast('Cập nhật lịch làm việc thành công')
    setTimeout(() => setToast(''), 3000)
  }

  const rangeLabel = `${pad(days[0].getDate())}/${pad(days[0].getMonth() + 1)} - ${pad(days[6].getDate())}/${pad(
    days[6].getMonth() + 1
  )}/${days[6].getFullYear()}`

  return (
    <div className="page-container pt-page pt-schedule" style={{ maxWidth: '1180px' }}>
      <div className="page-header">
        <h2>Lịch làm việc của tôi</h2>
        <p>Bấm vào từng khung giờ để mở (Trống) hoặc khóa (Bận). Nhớ bấm "Lưu lịch làm việc" khi xong.</p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2">
          <button className="btn-secondary" onClick={() => setWeekStart(addDays(weekStart, -7))}>← Tuần trước</button>
          <button className="btn-secondary" onClick={() => setWeekStart(getMonday(new Date()))}>Tuần này</button>
          <button className="btn-secondary" onClick={() => setWeekStart(addDays(weekStart, 7))}>Tuần sau →</button>
          <span className="ml-2 text-sm font-semibold text-white">{rangeLabel}</span>
        </div>
        <button
          className="btn-primary disabled:opacity-40 disabled:cursor-not-allowed"
          disabled={!dirty}
          onClick={handleSave}
        >
          Lưu lịch làm việc
        </button>
      </div>

      <div className="slot-legend">
        <div className="legend-item"><div className="legend-color" style={{ background: 'var(--brand-500)' }}></div><span>Trống</span></div>
        <div className="legend-item"><div className="legend-color" style={{ background: '#eab308' }}></div><span>Đã có Member đặt</span></div>
        <div className="legend-item"><div className="legend-color" style={{ background: '#ef4444' }}></div><span>Bận / nghỉ</span></div>
      </div>

      {warning && (
        <div className="mb-4 p-3 rounded-xl bg-amber-950/80 border border-amber-800/80 text-amber-300 text-xs font-medium">
          ⚠️ {warning}
        </div>
      )}

      <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900 p-3">
        <div className="grid gap-1.5 min-w-[780px]" style={{ gridTemplateColumns: '56px repeat(7, minmax(92px, 1fr))' }}>
          <div />
          {days.map((d, i) => {
            const date = toDateStr(d)
            return (
              <div
                key={date}
                className={`text-center rounded-xl py-2 border ${
                  date === todayStr ? 'border-emerald-500 bg-emerald-500/10' : 'border-slate-800 bg-slate-950'
                }`}
              >
                <div className="text-xs font-bold text-white">{DAY_NAMES[i]}</div>
                <div className="text-[11px] text-slate-400">{pad(d.getDate())}/{pad(d.getMonth() + 1)}</div>
                <div className="flex justify-center gap-1 mt-1.5">
                  <button
                    onClick={() => setWholeDay(date, 'OPEN')}
                    className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/30"
                  >
                    Mở hết
                  </button>
                  <button
                    onClick={() => {
                      if (window.confirm(`Báo nghỉ cả ngày ${pad(d.getDate())}/${pad(d.getMonth() + 1)}?`))
                        setWholeDay(date, 'BLOCKED')
                    }}
                    className="text-[10px] px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-300 hover:bg-rose-500/30"
                  >
                    Nghỉ
                  </button>
                </div>
              </div>
            )
          })}

          {TIMES.map((t) => (
            <Fragment key={t}>
              <div className="text-[11px] text-slate-400 flex items-center justify-end pr-1">{t}</div>
              {days.map((d) => {
                const date = toDateStr(d)
                const status = statusOf(date, t)
                const booking = status === 'BOOKED' ? findActiveBooking(CURRENT_PT_ID, date, t) : null
                return (
                  <button
                    key={date + t}
                    disabled={isPast(date, t)}
                    onClick={() => toggleSlot(date, t)}
                    title={booking ? `Member: ${booking.memberName}` : ''}
                    className={`h-8 rounded-lg border text-[10px] font-semibold transition disabled:opacity-30 disabled:cursor-not-allowed ${CELL[status].cls}`}
                  >
                    {CELL[status].label}
                  </button>
                )
              })}
            </Fragment>
          ))}
        </div>
      </div>

      {toast && (
        <div className="fixed top-20 right-6 z-[1000] px-4 py-3 rounded-xl bg-emerald-950 border border-emerald-700 text-emerald-300 text-sm shadow-xl">
          ✓ {toast}
        </div>
      )}
    </div>
  )
}
