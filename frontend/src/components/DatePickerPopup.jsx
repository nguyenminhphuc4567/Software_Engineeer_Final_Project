import { useEffect, useRef, useState } from 'react'

const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']
const WEEKDAY_FULL = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy']
const p2 = (n) => String(n).padStart(2, '0')
const toStr = (y, m, d) => `${y}-${p2(m + 1)}-${p2(d)}`
const parse = (s) => {
  const [y, m, d] = s.split('-').map(Number)
  return { y, m: m - 1, d }
}
const todayStr = () => {
  const t = new Date()
  return toStr(t.getFullYear(), t.getMonth(), t.getDate())
}
const pretty = (s) => {
  const { y, m, d } = parse(s)
  return `${WEEKDAY_FULL[new Date(y, m, d).getDay()]}, ${p2(d)}/${p2(m + 1)}/${y}`
}

/** Ô chọn ngày: bấm vào sẽ mở popup lịch tháng. value/min dạng YYYY-MM-DD */
export default function DatePickerPopup({ value, min, onChange, label = 'Chọn ngày tập' }) {
  const [open, setOpen] = useState(false)
  const [view, setView] = useState(() => {
    const v = parse(value)
    return { y: v.y, m: v.m }
  })
  const rootRef = useRef(null)
  const today = todayStr()
  const minStr = min || today

  // Mỗi lần mở, nhảy tới tháng của ngày đang chọn
  useEffect(() => {
    if (!open) return
    const v = parse(value)
    setView({ y: v.y, m: v.m })
  }, [open, value])

  // Đóng khi bấm ra ngoài hoặc nhấn ESC
  useEffect(() => {
    if (!open) return undefined
    const onDown = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false)
    }
    const onKey = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const first = new Date(view.y, view.m, 1).getDay()
  const offset = (first + 6) % 7 // tuần bắt đầu từ Thứ hai
  const daysInMonth = new Date(view.y, view.m + 1, 0).getDate()
  const cells = [
    ...Array(offset).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ]

  const minParts = parse(minStr)
  const canGoPrev = view.y > minParts.y || (view.y === minParts.y && view.m > minParts.m)
  const move = (delta) =>
    setView((v) => {
      const d = new Date(v.y, v.m + delta, 1)
      return { y: d.getFullYear(), m: d.getMonth() }
    })

  const pick = (day) => {
    const s = toStr(view.y, view.m, day)
    if (s < minStr) return
    onChange(s)
    setOpen(false)
  }

  return (
    <div className="relative inline-block w-full max-w-xs" ref={rootRef}>
      <span className="mb-1.5 block text-sm font-semibold text-slate-300">{label}</span>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="dialog"
        aria-expanded={open}
        className={`flex w-full items-center justify-between gap-3 rounded-xl border bg-slate-950 px-4 py-2.5 text-left text-sm text-white transition ${
          open
            ? 'border-emerald-500 ring-2 ring-emerald-500/20'
            : 'border-slate-700 hover:border-slate-500'
        }`}
      >
        <span className="flex items-center gap-2.5">
          <span aria-hidden="true">📅</span>
          <span className="font-semibold">{pretty(value)}</span>
        </span>
        <span
          aria-hidden="true"
          className={`text-sm text-slate-400 transition ${open ? 'rotate-180' : ''}`}
        >
          ▾
        </span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Chọn ngày trên lịch"
          className="absolute left-0 top-full z-50 mt-2 w-[308px] rounded-2xl border border-slate-700 bg-slate-900 p-4 shadow-2xl shadow-black/50"
        >
          <div className="mb-3 flex items-center justify-between">
            <button
              type="button"
              onClick={() => move(-1)}
              disabled={!canGoPrev}
              aria-label="Tháng trước"
              className="grid h-8 w-8 place-items-center rounded-lg text-slate-300 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-30"
            >
              ‹
            </button>
            <strong className="text-sm text-white">
              Tháng {view.m + 1}, {view.y}
            </strong>
            <button
              type="button"
              onClick={() => move(1)}
              aria-label="Tháng sau"
              className="grid h-8 w-8 place-items-center rounded-lg text-slate-300 hover:bg-slate-800"
            >
              ›
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center">
            {WEEKDAYS.map((w) => (
              <span key={w} className="py-1 text-sm font-semibold text-slate-500">
                {w}
              </span>
            ))}
            {cells.map((day, i) => {
              if (day === null) return <span key={`e${i}`} />
              const s = toStr(view.y, view.m, day)
              const disabled = s < minStr
              const selected = s === value
              const isToday = s === today
              return (
                <button
                  key={s}
                  type="button"
                  disabled={disabled}
                  onClick={() => pick(day)}
                  aria-label={pretty(s)}
                  aria-pressed={selected}
                  className={`h-9 rounded-lg text-sm font-medium transition ${
                    selected
                      ? 'bg-emerald-500 font-bold text-slate-950'
                      : disabled
                        ? 'cursor-not-allowed text-slate-700'
                        : 'text-slate-200 hover:bg-slate-800'
                  } ${isToday && !selected ? 'ring-1 ring-emerald-500/60' : ''}`}
                >
                  {day}
                </button>
              )
            })}
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-slate-800 pt-3">
            <button
              type="button"
              onClick={() => {
                onChange(today)
                setOpen(false)
              }}
              disabled={today < minStr}
              className="text-sm font-semibold text-emerald-400 hover:text-emerald-300 disabled:opacity-40"
            >
              Hôm nay
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-sm font-semibold text-slate-400 hover:text-white"
            >
              Đóng
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
