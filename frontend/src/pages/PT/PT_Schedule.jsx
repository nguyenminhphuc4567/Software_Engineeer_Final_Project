import { Fragment, useState } from 'react'

const pad = (n) => String(n).padStart(2, '0')
const fmt = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const addDays = (d, n) => {
  const x = new Date(d)
  x.setDate(x.getDate() + n)
  return x
}
const getMonday = (d) => {
  const x = new Date(d)
  x.setDate(x.getDate() - ((x.getDay() || 7) - 1))
  x.setHours(0, 0, 0, 0)
  return x
}
const DAY_NAMES = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']

// Khung giờ 30 phút từ 08:00 đến 18:00 (FR-17)
const TIMES = []
for (let h = 8; h < 18; h++) for (const m of ['00', '30']) TIMES.push(`${pad(h)}:${m}`)

// Mặc định: T2-T6 mở, nghỉ trưa 12:00-14:00 và cuối tuần khóa
const defaultStatus = (date, time) => {
  const dow = new Date(`${date}T00:00:00`).getDay() // 0 = CN, 6 = T7
  if (dow === 0 || dow === 6) return 'BLOCKED'
  const hour = Number(time.slice(0, 2))
  return hour >= 12 && hour < 14 ? 'BLOCKED' : 'OPEN'
}

// Dữ liệu giả: các slot đã có Member đặt (khớp với trang Yêu cầu booking)
const initialOverrides = {
  '2026-10-30_09:00': 'BOOKED',
  '2026-10-30_14:00': 'BOOKED',
  '2026-10-29_10:00': 'BOOKED',
}

const CELL = {
  OPEN: { label: 'Trống', cls: 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/25' },
  BLOCKED: { label: 'Bận', cls: 'bg-rose-500/10 border-rose-500/30 text-rose-400/80 hover:bg-rose-500/20' },
  BOOKED: { label: 'Đã đặt', cls: 'bg-amber-500/15 border-amber-500/40 text-amber-300 cursor-not-allowed' },
}

export default function PTSchedule() {
  const [weekStart, setWeekStart] = useState(getMonday(new Date()))
  const [overrides, setOverrides] = useState(initialOverrides)
  const [dirty, setDirty] = useState(false)
  const [warning, setWarning] = useState('')
  const [toast, setToast] = useState('')

  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i))
  const todayStr = fmt(new Date())

  const getStatus = (date, time) => overrides[`${date}_${time}`] ?? defaultStatus(date, time)
  const isPast = (date, time) => new Date(`${date}T${time}:00`) < new Date()

  const showToast = (text) => {
    setToast(text)
    setTimeout(() => setToast(''), 3000)
  }

  const toggleSlot = (date, time) => {
    const status = getStatus(date, time)
    if (status === 'BOOKED') {
      // UC-15 AF-1: không cho khóa slot đã có Member đặt
      setWarning(
        `Khung giờ ${time} ngày ${date.split('-').reverse().slice(0, 2).join('/')} đã có Member đặt lịch. ` +
          'Bạn cần liên hệ Admin/Staff để hỗ trợ hủy/đổi lịch trước khi đóng slot.'
      )
      return
    }
    setWarning('')
    setDirty(true)
    setOverrides((prev) => ({ ...prev, [`${date}_${time}`]: status === 'OPEN' ? 'BLOCKED' : 'OPEN' }))
  }

  // Đặt trạng thái cho cả ngày (bỏ qua slot đã qua và slot đã có người đặt)
  const setWholeDay = (date, target) => {
    const next = {}
    let skippedBooked = false
    TIMES.forEach((t) => {
      const status = getStatus(date, t)
      if (isPast(date, t)) return
      if (status === 'BOOKED') {
        skippedBooked = true
        return
      }
      next[`${date}_${t}`] = target
    })
    setOverrides((prev) => ({ ...prev, ...next }))
    setDirty(true)
    setWarning(
      skippedBooked
        ? 'Một số khung giờ đã có Member đặt nên được giữ nguyên. Hãy liên hệ Staff để xử lý các lịch này.'
        : ''
    )
  }

  const handleSave = () => {
    // TODO: gọi API PUT /pt/schedule khi có backend
    setDirty(false)
    showToast('Cập nhật lịch làm việc thành công')
  }

  const rangeLabel = `${pad(days[0].getDate())}/${pad(days[0].getMonth() + 1)} - ${pad(days[6].getDate())}/${pad(
    days[6].getMonth() + 1
  )}/${days[6].getFullYear()}`

  return (
    <div className="page-container" style={{ maxWidth: '1180px' }}>
      <div className="page-header">
        <h2>Lịch làm việc của tôi</h2>
        <p>Bấm vào từng khung giờ để mở (Trống) hoặc khóa (Bận). Nhớ bấm "Lưu lịch làm việc" khi xong.</p>
      </div>

      {/* Thanh công cụ: chuyển tuần + lưu */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2">
          <button className="btn-secondary" onClick={() => setWeekStart(addDays(weekStart, -7))}>← Tuần trước</button>
          <button className="btn-secondary" onClick={() => setWeekStart(getMonday(new Date()))}>Tuần này</button>
          <button className="btn-secondary" onClick={() => setWeekStart(addDays(weekStart, 7))}>Tuần sau →</button>
          <span className="ml-2 text-sm font-semibold text-white">{rangeLabel}</span>
        </div>
        <button className="btn-primary disabled:opacity-40 disabled:cursor-not-allowed" disabled={!dirty} onClick={handleSave}>
          Lưu lịch làm việc
        </button>
      </div>

      {/* Chú giải (FR-14: không chỉ dựa vào màu, có kèm chữ) */}
      <div className="slot-legend">
        <div className="legend-item"><div className="legend-color" style={{ background: '#22c55e' }}></div><span>Trống</span></div>
        <div className="legend-item"><div className="legend-color" style={{ background: '#eab308' }}></div><span>Đã có Member đặt</span></div>
        <div className="legend-item"><div className="legend-color" style={{ background: '#ef4444' }}></div><span>Bận / nghỉ</span></div>
      </div>

      {warning && (
        <div className="mb-4 p-3 rounded-xl bg-amber-950/80 border border-amber-800/80 text-amber-300 text-xs font-medium">
          ⚠️ {warning}
        </div>
      )}

      <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900 p-3">
        <div
          className="grid gap-1.5 min-w-[780px]"
          style={{ gridTemplateColumns: '56px repeat(7, minmax(92px, 1fr))' }}
        >
          <div />
          {days.map((d, i) => {
            const date = fmt(d)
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
                const date = fmt(d)
                const status = getStatus(date, t)
                const past = isPast(date, t)
                return (
                  <button
                    key={date + t}
                    disabled={past}
                    onClick={() => toggleSlot(date, t)}
                    className={`h-8 rounded-lg border text-[10px] font-semibold transition ${CELL[status].cls} ${
                      past ? 'opacity-30 !cursor-not-allowed' : ''
                    }`}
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