export const pad = (n) => String(n).padStart(2, '0')

export const toDateStr = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

export const addDays = (d, n) => {
  const x = new Date(d)
  x.setDate(x.getDate() + n)
  return x
}

export const getMonday = (d) => {
  const x = new Date(d)
  x.setDate(x.getDate() - ((x.getDay() || 7) - 1))
  x.setHours(0, 0, 0, 0)
  return x
}

// '2026-10-30' -> '30/10/2026'
export const fmtDate = (s) => s.split('-').reverse().join('/')

export const toDateTime = (date, time) => new Date(`${date}T${time}:00`)
export const isPast = (date, time) => toDateTime(date, time) < new Date()

export const daysBetween = (fromStr, toStr) =>
  Math.round((new Date(`${toStr}T00:00:00`) - new Date(`${fromStr}T00:00:00`)) / 86400000)

// Khung giờ 30 phút từ 08:00 đến 18:00 (FR-17)
export const TIMES = []
for (let h = 8; h < 18; h++) for (const m of ['00', '30']) TIMES.push(`${pad(h)}:${m}`)

// '09:00' -> '09:30'
export const slotEnd = (start) => {
  const [h, m] = start.split(':').map(Number)
  const total = h * 60 + m + 30
  return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`
}

// Lịch mặc định của PT: nghỉ Chủ nhật và nghỉ trưa 12:00-14:00
export const defaultSlotStatus = (date, time) => {
  const dow = new Date(`${date}T00:00:00`).getDay() // 0 = Chủ nhật
  if (dow === 0) return 'BLOCKED'
  const hour = Number(time.slice(0, 2))
  return hour >= 12 && hour < 14 ? 'BLOCKED' : 'OPEN'
}
