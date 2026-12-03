import { Fragment, useEffect, useMemo, useState } from 'react'
import { api } from '../../services/http'
import { TIMES, pad, toDateStr, addDays, getMonday, isPast, fmtDate } from '../../utils/datetime'

const DAY_NAMES = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']

const CELL = {
  OPEN: {
    label: 'Trống',
    cls: 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/25',
  },
  BLOCKED: {
    label: 'Bận',
    cls: 'bg-rose-500/10 border-rose-500/30 text-rose-400/80 hover:bg-rose-500/20',
  },
  BOOKED: {
    label: 'Đã đặt',
    cls: 'bg-amber-500/15 border-amber-500/40 text-amber-300 cursor-not-allowed',
  },
  // Chỉ phát sinh khi nối backend: ô chưa có slot nào trong CSDL
  UNAVAILABLE: {
    label: '—',
    cls: 'bg-slate-950 border-slate-900 text-slate-700 cursor-not-allowed',
  },
}

export default function PTSchedule() {
  const [weekStart, setWeekStart] = useState(getMonday(new Date()))
  const [slots, setSlots] = useState([]) // dữ liệu từ backend: [{ id, date, start, status, memberName? }]
  const [draft, setDraft] = useState({}) // thay đổi chưa lưu: { [slotId]: true (mở) | false (khóa) }
  const [warning, setWarning] = useState('')
  const [toast, setToast] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [loadError, setLoadError] = useState('')

  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i))
  const from = toDateStr(days[0])
  const to = toDateStr(days[6])
  const todayStr = toDateStr(new Date())
  const dirty = Object.keys(draft).length > 0

  // Tra nhanh slot theo ngày + giờ bắt đầu
  const byKey = useMemo(() => new Map(slots.map((s) => [`${s.date}_${s.start}`, s])), [slots])

  // ---------- gọi backend ----------

  const refreshSlots = async () => {
    setLoadError('')
    const rows = await api.ptSchedule(from, to)
    setSlots(rows || [])
  }

  useEffect(() => {
    let active = true
    setLoading(true)
    api
      .ptSchedule(from, to)
      .then((rows) => {
        if (active) {
          setSlots(rows || [])
          setLoadError('')
        }
      })
      .catch((e) => {
        if (active) setLoadError(e.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [from, to])

  // ---------- logic hiển thị (giữ như bản cũ) ----------

  // Trạng thái gốc từ server (không tính draft): 'OPEN' | 'BLOCKED' | 'BOOKED' | 'UNAVAILABLE'
  const baseOf = (date, time) => {
    const slot = byKey.get(`${date}_${time}`)
    if (!slot) return 'UNAVAILABLE'
    if (slot.status === 'BOOKED') return 'BOOKED'
    return slot.status === 'AVAILABLE' ? 'OPEN' : 'BLOCKED'
  }

  const statusOf = (date, time) => {
    const base = baseOf(date, time)
    if (base === 'BOOKED' || base === 'UNAVAILABLE') return base
    const slot = byKey.get(`${date}_${time}`)
    const changed = draft[slot.id]
    if (changed === undefined) return base
    return changed ? 'OPEN' : 'BLOCKED'
  }

  const setDraftFor = (slot, available) => {
    const baseAvailable = slot.status === 'AVAILABLE'
    setDraft((prev) => {
      const next = { ...prev }
      if (available === baseAvailable) delete next[slot.id]
      else next[slot.id] = available
      return next
    })
  }

  const toggleSlot = (date, time) => {
    const slot = byKey.get(`${date}_${time}`)
    if (!slot) return
    const current = statusOf(date, time)
    if (current === 'BOOKED') {
      // UC-15 AF-1
      setWarning(
        `Khung giờ ${time} ngày ${fmtDate(date)} đã có Member đặt lịch. Bạn cần liên hệ Admin/Staff để hỗ trợ hủy/đổi lịch trước khi đóng slot.`,
      )
      return
    }
    setWarning('')
    setDraftFor(slot, current !== 'OPEN')
  }

  // Mở hết / nghỉ cả ngày (bỏ qua slot đã qua và slot đã có người đặt)
  const setWholeDay = (date, available) => {
    const daySlots = TIMES.map((t) => byKey.get(`${date}_${t}`)).filter(
      (s) => s && !isPast(date, s.start),
    )
    const hasBooked = daySlots.some((s) => s.status === 'BOOKED')
    setDraft((prev) => {
      const next = { ...prev }
      daySlots.forEach((s) => {
        if (s.status === 'BOOKED') return
        if (available === (s.status === 'AVAILABLE')) delete next[s.id]
        else next[s.id] = available
      })
      return next
    })
    setWarning(
      hasBooked
        ? 'Một số khung giờ đã có Member đặt nên được giữ nguyên. Hãy liên hệ Staff để xử lý các lịch này.'
        : '',
    )
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      const changes = Object.entries(draft).map(([id, available]) => ({
        id: Number(id),
        available,
      }))
      const rows = await api.updatePtSchedule(changes, from, to)
      setSlots(rows || [])
      setDraft({})
      setWarning('')
      setToast('Cập nhật lịch làm việc thành công')
      setTimeout(() => setToast(''), 3000)
    } catch (e) {
      setWarning(e.message)
      // 409: slot vừa có người đặt trong lúc PT đang chỉnh -> tải lại dữ liệu mới nhất
      if (e.status === 409) refreshSlots().catch((err) => setLoadError(err.message))
    } finally {
      setSaving(false)
    }
  }

  const rangeLabel = `${pad(days[0].getDate())}/${pad(days[0].getMonth() + 1)} - ${pad(days[6].getDate())}/${pad(
    days[6].getMonth() + 1,
  )}/${days[6].getFullYear()}`

  return (
    <div className="page-container pt-page pt-schedule" style={{ maxWidth: '1180px' }}>
      <div className="page-header">
        <h2>Lịch làm việc của tôi</h2>
        <p>
          Bấm vào từng khung giờ để mở (Trống) hoặc khóa (Bận). Nhớ bấm "Lưu lịch làm việc" khi
          xong.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2">
          <button className="btn-secondary" onClick={() => setWeekStart(addDays(weekStart, -7))}>
            ← Tuần trước
          </button>
          <button className="btn-secondary" onClick={() => setWeekStart(getMonday(new Date()))}>
            Tuần này
          </button>
          <button className="btn-secondary" onClick={() => setWeekStart(addDays(weekStart, 7))}>
            Tuần sau →
          </button>
          <span className="ml-2 text-sm font-semibold text-white">{rangeLabel}</span>
        </div>
        <button
          className="btn-primary disabled:opacity-40 disabled:cursor-not-allowed"
          disabled={!dirty || saving}
          onClick={handleSave}
        >
          {saving ? 'Đang lưu…' : 'Lưu lịch làm việc'}
        </button>
      </div>

      <div className="slot-legend">
        <div className="legend-item">
          <div className="legend-color" style={{ background: 'var(--brand-500)' }}></div>
          <span>Trống</span>
        </div>
        <div className="legend-item">
          <div className="legend-color" style={{ background: '#eab308' }}></div>
          <span>Đã có Member đặt</span>
        </div>
        <div className="legend-item">
          <div className="legend-color" style={{ background: '#ef4444' }}></div>
          <span>Bận / nghỉ</span>
        </div>
      </div>

      {loadError && (
        <div
          role="alert"
          className="mb-4 p-3 rounded-xl bg-rose-950/80 border border-rose-800/80 text-rose-300 text-sm font-medium"
        >
          {loadError}
          <button
            className="underline ml-3"
            onClick={() => refreshSlots().catch((e) => setLoadError(e.message))}
          >
            Thử lại
          </button>
        </div>
      )}

      {warning && (
        <div className="mb-4 p-3 rounded-xl bg-amber-950/80 border border-amber-800/80 text-amber-300 text-sm font-medium">
          ⚠️ {warning}
        </div>
      )}

      {loading ? (
        <p className="text-slate-400">Đang tải lịch làm việc…</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900 p-3">
          <div
            className="grid gap-1.5 min-w-[780px]"
            style={{ gridTemplateColumns: '56px repeat(7, minmax(92px, 1fr))' }}
          >
            <div />
            {days.map((d, i) => {
              const date = toDateStr(d)
              return (
                <div
                  key={date}
                  className={`text-center rounded-xl py-2 border ${
                    date === todayStr
                      ? 'border-emerald-500 bg-emerald-500/10'
                      : 'border-slate-800 bg-slate-950'
                  }`}
                >
                  <div className="text-sm font-bold text-white">{DAY_NAMES[i]}</div>
                  <div className="text-sm text-slate-400">
                    {pad(d.getDate())}/{pad(d.getMonth() + 1)}
                  </div>
                  <div className="flex justify-center gap-1 mt-1.5">
                    <button
                      onClick={() => setWholeDay(date, true)}
                      className="text-sm px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/30"
                    >
                      Mở hết
                    </button>
                    <button
                      onClick={() => {
                        if (
                          window.confirm(
                            `Báo nghỉ cả ngày ${pad(d.getDate())}/${pad(d.getMonth() + 1)}?`,
                          )
                        )
                          setWholeDay(date, false)
                      }}
                      className="text-sm px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-300 hover:bg-rose-500/30"
                    >
                      Nghỉ
                    </button>
                  </div>
                </div>
              )
            })}

            {TIMES.map((t) => (
              <Fragment key={t}>
                <div className="text-sm text-slate-400 flex items-center justify-end pr-1">{t}</div>
                {days.map((d) => {
                  const date = toDateStr(d)
                  const status = statusOf(date, t)
                  const slot = byKey.get(`${date}_${t}`)
                  const memberName = status === 'BOOKED' ? slot?.memberName : null
                  return (
                    <button
                      key={date + t}
                      disabled={status === 'UNAVAILABLE' || isPast(date, t)}
                      onClick={() => toggleSlot(date, t)}
                      title={memberName ? `Member: ${memberName}` : ''}
                      className={`h-8 rounded-lg border text-sm font-semibold transition disabled:opacity-30 disabled:cursor-not-allowed ${CELL[status].cls}`}
                    >
                      {CELL[status].label}
                    </button>
                  )
                })}
              </Fragment>
            ))}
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
