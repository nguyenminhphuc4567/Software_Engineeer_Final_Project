import http from 'node:http'
const users = [{ id: 7, email: 'member1@fithub.vn', phone: '0900000101', role: 'MEMBER', status: 'ACTIVE', fullName: 'Nguyễn Văn A', password: 'Password1' },
  { id: 2, email: 'staff@fithub.vn', phone: '0900000002', role: 'STAFF', status: 'ACTIVE', fullName: 'Staff', password: 'Password1' }]
const plans = [
 { id: 1, name: 'Gói Cơ Bản', price: 500000, durationDays: 30, ptSessions: 2, benefits: ['Phòng tập'], terms: null, featured: false },
 { id: 2, name: 'Gói Tiêu Chuẩn', price: 1500000, durationDays: 30, ptSessions: 10, benefits: ['Phòng tập','10 buổi PT'], terms: null, featured: true },
 { id: 3, name: 'Gói VIP', price: 3000000, durationDays: 90, ptSessions: 30, benefits: [], terms: null, featured: false }]
const mem = {}; const buys = {}; let nid = 100
const ymd = (d) => d.toISOString().slice(0, 10)
const add = (s, n) => { const d = new Date(s + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return ymd(d) }
const send = (res, code, body) => { res.writeHead(code, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': '*' }); res.end(body === undefined ? '' : JSON.stringify(body)) }
const dto = (u) => { const { password: _password, ...r } = u; return r }
const view = (m) => { if (!m) return null; const t = ymd(new Date()); const st = m.end < t ? 'EXPIRED' : 'ACTIVE'
  return { id: m.id, planId: m.planId, planName: m.planName, status: st, startDate: m.start, endDate: m.end, totalSessions: m.total, remainingSessions: m.rem, daysRemaining: Math.max(0, (new Date(m.end) - new Date(t)) / 864e5), bookable: st === 'ACTIVE' && m.rem > 0, reason: st === 'EXPIRED' ? 'Gói đã hết hạn' : null } }
http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') return send(res, 204)
  const url = new URL(req.url, 'http://x'); let body = ''; for await (const c of req) body += c; const j = body ? JSON.parse(body) : {}
  const tok = (req.headers.authorization || '').replace('Bearer ', ''); const me = users.find((u) => 'tok-' + u.id === tok)
  await new Promise((r) => setTimeout(r, 120))
  const p = url.pathname
  if (p === '/api/auth/register') {
    const e = {}
    if (!j.fullName?.trim()) e.fullName = 'Họ tên không được để trống'
    if (!/^\d{10,11}$/.test(j.phone || '')) e.phone = 'Số điện thoại không hợp lệ'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(j.email || '')) e.email = 'Email không hợp lệ'
    if (!/^(?=.*\d)(?=.*[A-Z]).{8,}$/.test(j.password || '')) e.password = 'Mật khẩu yếu'
    if (Object.keys(e).length) return send(res, 400, { message: 'Dữ liệu không hợp lệ.', errors: e })
    if (users.some((u) => u.email === j.email.toLowerCase())) return send(res, 409, { message: 'Tài khoản đã tồn tại.', errors: { email: 'Email này đã được đăng ký.' } })
    const u = { id: nid++, email: j.email.toLowerCase(), phone: j.phone, role: 'MEMBER', status: 'ACTIVE', fullName: j.fullName.trim(), password: j.password }
    users.push(u); return send(res, 201, dto(u))
  }
  if (p === '/api/auth/login') {
    const u = users.find((x) => (x.email === j.identifier?.toLowerCase() || x.phone === j.identifier) && x.password === j.password)
    if (!u) return send(res, 401, { message: 'Thông tin đăng nhập không chính xác.' })
    return send(res, 200, { token: 'tok-' + u.id, expiresAt: new Date(Date.now() + 6048e5).toISOString(), user: dto(u) })
  }
  if (p === '/api/plans' && req.method === 'GET') {
    const q = url.searchParams; let l = plans.filter((x) => (!q.get('durationDays') || x.durationDays == q.get('durationDays')) && (!q.get('minPrice') || x.price >= +q.get('minPrice')) && (!q.get('maxPrice') || x.price <= +q.get('maxPrice')))
    return send(res, 200, l)
  }
  if (!me) return send(res, 401, { message: 'Bạn cần đăng nhập.' })
  if (p === '/api/me') return send(res, 200, dto(me))
  if (me.role !== 'MEMBER') return send(res, 403, { message: 'Bạn không có quyền.' })
  if (p === '/api/memberships/current') { const v = view(mem[me.id]); return v ? send(res, 200, v) : send(res, 204) }
  if (p === '/api/memberships/purchases') return send(res, 200, buys[me.id] || [])
  if (p === '/api/memberships' && req.method === 'POST') {
    const plan = plans.find((x) => x.id === j.planId); if (!plan) return send(res, 404, { message: 'Không tìm thấy gói.' })
    if (!['CASH', 'TRANSFER', 'SIMULATED'].includes(j.paymentMethod)) return send(res, 400, { message: 'Phương thức thanh toán không hợp lệ.', errors: { paymentMethod: 'không hợp lệ' } })
    if (j.simulateFail) return send(res, 500, {})
    const t = ymd(new Date()); const cur = mem[me.id]; const ext = j.mode === 'EXTEND' && cur && cur.end >= t
    mem[me.id] = { id: nid++, planId: plan.id, planName: plan.name, start: ext ? cur.start : t, end: add(ext ? cur.end : t, plan.durationDays), total: (ext ? cur.total : 0) + plan.ptSessions, rem: (ext ? cur.rem : 0) + plan.ptSessions }
    const pu = { id: nid++, code: 'INV-' + nid, membershipId: mem[me.id].id, itemName: plan.name, amount: plan.price, method: j.paymentMethod, status: 'PAID', paidAt: t }
    ;(buys[me.id] ||= []).unshift(pu)
    return send(res, 201, { membership: view(mem[me.id]), purchase: pu, extended: !!ext })
  }
  send(res, 404, { message: 'x' })
}).listen(8080, () => console.log('mock on 8080'))
