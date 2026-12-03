import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useMembership } from '../../context/MembershipContext'
import { useAppData } from '../../context/AppDataContext'
import { useAuth } from '../../context/AuthContext'
import { api } from '../../services/http'
import { fmtDate, toDateStr, addDays } from '../../utils/datetime'
import LoadingState from '../../components/LoadingState'

const money = (n) => `${Number(n || 0).toLocaleString('vi-VN')} ₫`

const STATUS_LABEL = { ACTIVE: 'Đang hoạt động', EXPIRED: 'Hết hạn', CANCELLED: 'Đã hủy' }
const STATUS_BADGE = {
  ACTIVE: 'badge-active',
  EXPIRED: 'badge-expired',
  CANCELLED: 'badge-cancelled',
}

// Chỉ còn thanh toán tiền mặt tại quầy: hội viên tạo hóa đơn chờ thu, Staff xác nhận đã thu thì gói mới kích hoạt
const PAYMENT_METHODS = [
  {
    id: 'CASH',
    label: 'Tiền mặt tại quầy',
    hint: 'Thanh toán trực tiếp tại quầy lễ tân, nhân viên xác nhận đã thu thì gói được kích hoạt.',
  },
]

const PRICE_FILTERS = [
  ['ALL', 'Tất cả mức giá'],
  ['under1m', 'Dưới 1.000.000 ₫'],
  ['1to3m', '1.000.000 – 3.000.000 ₫'],
  ['over3m', 'Trên 3.000.000 ₫'],
]
// Bộ lọc giá gửi lên server (minPrice/maxPrice); server mới là nơi lọc và kiểm tra tham số
const PRICE_QUERY = {
  ALL: {},
  under1m: { maxPrice: 999999.99 },
  '1to3m': { minPrice: 1000000, maxPrice: 3000000 },
  over3m: { minPrice: 3000000.01 },
}

// Giữ nhãn các phương thức cũ để hóa đơn đã tạo trước đây vẫn hiển thị đúng
const METHOD_LABEL = {
  CASH: 'Tiền mặt tại quầy',
  TRANSFER: 'Chuyển khoản ngân hàng',
  SIMULATED: 'Thẻ / Ví điện tử (giả lập)',
}

// Icon ổ khóa vẽ bằng SVG (không dùng emoji)
function LockIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }}>
      <rect x="5" y="11" width="14" height="10" rx="2" stroke="currentColor" strokeWidth="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

const durationLabel = (days) =>
  days % 365 === 0
    ? `${days / 365} năm (${days} ngày)`
    : days % 30 === 0
      ? `${days / 30} tháng (${days} ngày)`
      : `${days} ngày`

// Quyền lợi: dùng danh sách perks nếu có, nếu không thì sinh từ thông tin gói + mô tả
function getPerks(plan) {
  if (Array.isArray(plan.benefits) && plan.benefits.length) return plan.benefits
  const fromDescription = []
  return [
    `Sử dụng đầy đủ dịch vụ phòng tập trong ${plan.durationDays} ngày`,
    Number(plan.ptSessions) > 0
      ? `${plan.ptSessions} buổi huấn luyện cá nhân (PT)`
      : 'Không kèm buổi PT',
    ...fromDescription,
  ]
}

export default function PlansPage() {
  const { membership, state: mState, error: mError, refresh } = useMembership()
  const { registerMembership } = useAppData()
  const { user } = useAuth()
  const [filterDuration, setFilterDuration] = useState('ALL')
  const [filterPrice, setFilterPrice] = useState('ALL')
  const [plans, setPlans] = useState([])
  const [page, setPage] = useState(0)
  const [pageInfo, setPageInfo] = useState({ totalItems: 0, totalPages: 0 })
  const [durations, setDurations] = useState([])
  const [plansState, setPlansState] = useState('loading') // loading | ready | error
  const [plansError, setPlansError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [selectedPlan, setSelectedPlan] = useState(null)
  const [step, setStep] = useState('detail') // detail | checkout | success
  const method = PAYMENT_METHODS[0].id
  // Popup xác nhận thanh toán bằng mật khẩu hội viên (giống popup thu tiền của Staff)
  const [payConfirmOpen, setPayConfirmOpen] = useState(false)
  const [payPassword, setPayPassword] = useState('')
  const [payError, setPayError] = useState('')
  const [mode, setMode] = useState('EXTEND') // EXTEND | REPLACE (khi đang có gói ACTIVE)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState(null)

  const today = toDateStr(new Date())
  // FR-09: trạng thái do server tính theo ngày (ACTIVE xanh lá, EXPIRED đỏ, CANCELLED xám)
  const status = membership?.status || null
  const hasActive = status === 'ACTIVE'
  const daysLeft = membership?.daysRemaining ?? 0
  const pct = membership?.totalSessions
    ? Math.min(100, Math.round((membership.remainingSessions / membership.totalSessions) * 100))
    : 0

  // FR-05: lọc theo thời hạn/giá được thực hiện ở server
  useEffect(() => {
    const ctrl = new AbortController()
    setPlansState('loading')
    const query = {
      ...PRICE_QUERY[filterPrice],
      durationDays: filterDuration === 'ALL' ? undefined : filterDuration,
      sort: 'price_asc',
      page,
      size: 20,
    }
    api
      .plans(query, ctrl.signal)
      .then((result) => {
        const list = Array.isArray(result) ? result : result.items || []
        setPlans(list)
        setPageInfo(Array.isArray(result) ? { totalItems: list.length, totalPages: 1 } : result)
        if (filterDuration === 'ALL' && filterPrice === 'ALL' && page === 0)
          setDurations([...new Set(list.map((p) => p.durationDays))].sort((a, b) => a - b))
        setPlansState('ready')
      })
      .catch((e) => {
        if (ctrl.signal.aborted) return
        setPlansError(e.message)
        setPlansState('error')
      })
    return () => ctrl.abort()
  }, [filterDuration, filterPrice, page, reloadKey])
  const filteredPlans = plans

  const openPlan = (plan) => {
    setSelectedPlan(plan)
    setStep('detail')
    setMode('EXTEND')
    setPayConfirmOpen(false)
    setPayPassword('')
    setPayError('')
    setError('')
    setResult(null)
  }
  const closeModal = () => {
    setSelectedPlan(null)
    setPayConfirmOpen(false)
    setPayPassword('')
    setPayError('')
  }

  const openPayConfirm = () => {
    setError('')
    setPayError('')
    setPayPassword('')
    setPayConfirmOpen(true)
  }

  // Xem trước hóa đơn tạm tính (FR-07). Chỉ để hiển thị: ngày và số buổi chính thức do server tính khi đăng ký
  const preview = (plan) => {
    const extend = hasActive && mode === 'EXTEND'
    const baseEnd = extend ? membership.endDate : today
    return {
      extend,
      endDate: toDateStr(addDays(new Date(`${baseEnd}T00:00:00`), Number(plan.durationDays) || 0)),
      sessionsAfter: (extend ? membership.remainingSessions : 0) + (Number(plan.ptSessions) || 0),
    }
  }

  // Mật khẩu chỉ nằm trong state của popup và được gửi lên server để xác minh; xóa ngay sau khi gửi
  const confirmPayment = async (e) => {
    if (e) e.preventDefault()
    if (submitting) return
    if (!payPassword.trim()) {
      setPayError('Vui lòng nhập mật khẩu tài khoản của bạn để xác nhận thanh toán.')
      return
    }
    setSubmitting(true)
    setPayError('')
    const res = await registerMembership(selectedPlan.id, method, {
      mode: hasActive ? mode : 'REPLACE',
      password: payPassword,
    })
    setSubmitting(false)
    if (!res.ok) {
      setPayError(res.message || 'Mật khẩu không chính xác hoặc lỗi hệ thống.')
      return
    }
    setPayPassword('')
    setPayConfirmOpen(false)
    setResult(res)
    setStep('success')
  }

  return (
    <div className="page-container member-page member-plans">
      {/* FR-08, FR-09: Thẻ gói hiện tại */}
      {mState === 'loading' && !membership && (
        <div className="membership-banner" role="status">
          <p className="text-sm text-slate-300">Đang tải thông tin gói của bạn…</p>
        </div>
      )}
      {mState === 'error' && !membership && (
        <div className="membership-banner" role="alert">
          <p className="text-sm text-rose-300">⚠️ {mError}</p>
          <button className="btn-secondary" onClick={refresh}>
            Thử lại
          </button>
        </div>
      )}
      {(mState === 'ready' || membership) && (
        <div className="membership-banner">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <h3 className="text-xl font-bold text-white">
                {membership?.planName || 'Chưa có gói'}
              </h3>
              {status && (
                <span className={`badge ${STATUS_BADGE[status]}`}>{STATUS_LABEL[status]}</span>
              )}
            </div>
            {membership ? (
              <>
                <p className="mt-2 text-sm text-slate-300">
                  Hiệu lực: {fmtDate(membership.startDate)} – {fmtDate(membership.endDate)}
                  {hasActive ? ` (còn ${daysLeft} ngày)` : ''}
                </p>
                {!membership.bookable && membership.reason && (
                  <p className="mt-1 text-sm text-amber-300">
                    Chưa thể đặt lịch PT: {membership.reason}
                  </p>
                )}
                <div className="progress-bar-container">
                  <div className="progress-bar-fill" style={{ width: `${pct}%` }} />
                </div>
                <p className="mt-2 text-sm text-slate-400">
                  Đã dùng {Math.max(0, membership.totalSessions - membership.remainingSessions)} /{' '}
                  {membership.totalSessions} buổi PT
                </p>
              </>
            ) : (
              <p className="mt-2 text-sm text-slate-300">
                Bạn chưa đăng ký gói nào. Hãy chọn một gói bên dưới để bắt đầu.
              </p>
            )}
          </div>
          <div className="text-right">
            <div className="text-3xl font-extrabold text-white">
              {membership?.remainingSessions ?? 0}
            </div>
            <div className="text-sm text-slate-400">Buổi PT còn lại</div>
          </div>
        </div>
      )}

      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-white">Các gói tập Membership</h2>
          <p className="mt-1 text-sm text-slate-400">
            Chọn gói tập phù hợp để bắt đầu lộ trình rèn luyện sức khỏe.
          </p>
        </div>
        {/* FR-05: lọc theo giá / thời hạn */}
        <div className="flex flex-wrap gap-3">
          <select
            value={filterDuration}
            onChange={(e) => {
              setPage(0)
              setFilterDuration(e.target.value)
            }}
            aria-label="Lọc theo thời hạn"
            style={{ width: 'auto' }}
          >
            <option value="ALL">Tất cả thời hạn</option>
            {durations.map((d) => (
              <option key={d} value={d}>
                {durationLabel(d)}
              </option>
            ))}
          </select>
          <select
            value={filterPrice}
            onChange={(e) => {
              setPage(0)
              setFilterPrice(e.target.value)
            }}
            aria-label="Lọc theo giá"
            style={{ width: 'auto' }}
          >
            {PRICE_FILTERS.map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* FR-05: lưới gói – tên, giá, 3 quyền lợi nổi bật */}
      {plansState === 'loading' ? (
        <LoadingState className="rounded-2xl border border-slate-800 bg-slate-900/50 py-16 text-slate-400">
          Đang tải danh sách gói tập…
        </LoadingState>
      ) : plansState === 'error' ? (
        <div
          className="rounded-2xl border border-rose-900 bg-slate-900/50 py-16 text-center text-sm text-rose-300"
          role="alert"
        >
          ⚠️ {plansError}
          <div className="mt-4">
            <button className="btn-secondary" onClick={() => setReloadKey((k) => k + 1)}>
              Thử lại
            </button>
          </div>
        </div>
      ) : filteredPlans.length === 0 ? (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/50 py-16 text-center text-sm text-slate-400">
          Không có gói tập phù hợp với bộ lọc.
          <div className="mt-4">
            <button
              className="btn-secondary"
              onClick={() => {
                setPage(0)
                setFilterDuration('ALL')
                setFilterPrice('ALL')
              }}
            >
              Xóa bộ lọc
            </button>
          </div>
        </div>
      ) : (
        <div className="plans-grid">
          {filteredPlans.map((plan) => (
            <div key={plan.id} className={`plan-card ${plan.featured ? 'featured' : ''}`}>
              {plan.featured && (
                <span className="absolute -top-3 right-5 rounded-full bg-emerald-500 px-3 py-0.5 text-sm font-bold text-slate-950">
                  PHỔ BIẾN NHẤT
                </span>
              )}
              <div>
                <h3 className="text-lg font-bold text-white">{plan.name}</h3>
                <div className="plan-price">
                  {money(plan.price)} <small>/ {plan.durationDays} ngày</small>
                </div>
                <ul className="plan-perks">
                  {getPerks(plan)
                    .slice(0, 3)
                    .map((perk, i) => (
                      <li key={i}>{perk}</li>
                    ))}
                </ul>
              </div>
              <button className="btn-primary w-full" onClick={() => openPlan(plan)}>
                Xem chi tiết & Đăng ký
              </button>
            </div>
          ))}
        </div>
      )}
      {plansState === 'ready' && pageInfo.totalPages > 1 && (
        <nav
          className="mt-6 flex items-center justify-center gap-4"
          aria-label="Phân trang gói tập"
        >
          <button
            className="btn-secondary"
            disabled={page <= 0}
            onClick={() => setPage((p) => Math.max(0, p - 1))}
          >
            Trang trước
          </button>
          <span aria-live="polite">
            Trang {page + 1} / {pageInfo.totalPages} · {pageInfo.totalItems} gói
          </span>
          <button
            className="btn-secondary"
            disabled={page + 1 >= pageInfo.totalPages}
            onClick={() => setPage((p) => Math.min(pageInfo.totalPages - 1, p + 1))}
          >
            Trang sau
          </button>
        </nav>
      )}

      {selectedPlan && (
        <div
          className="fixed inset-0 z-[999] flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-sm"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && step !== 'checkout') closeModal()
          }}
        >
          <div
            className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl"
            role="dialog"
            aria-modal="true"
          >
            {/* FR-06: chi tiết gói */}
            {step === 'detail' && (
              <>
                <p className="text-sm font-bold tracking-wider text-emerald-400">CHI TIẾT GÓI</p>
                <h3 className="mt-1 text-xl font-bold text-white">{selectedPlan.name}</h3>
                <p className="mt-1 text-2xl font-extrabold text-emerald-400">
                  {money(selectedPlan.price)}
                </p>
                <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                  <div className="rounded-xl bg-slate-950 p-3">
                    <span className="block text-sm text-slate-400">Thời hạn</span>
                    <strong className="text-white">{selectedPlan.durationDays} ngày</strong>
                  </div>
                  <div className="rounded-xl bg-slate-950 p-3">
                    <span className="block text-sm text-slate-400">Buổi PT đính kèm</span>
                    <strong className="text-white">{selectedPlan.ptSessions} buổi</strong>
                  </div>
                </div>
                <h4 className="mt-5 text-sm font-bold text-white">Quyền lợi đầy đủ</h4>
                <ul className="mt-2 space-y-2 text-sm text-slate-300">
                  {getPerks(selectedPlan).map((perk, i) => (
                    <li key={i} className="flex gap-2">
                      <span className="font-bold text-emerald-400">✓</span>
                      {perk}
                    </li>
                  ))}
                </ul>
                <h4 className="mt-5 text-sm font-bold text-white">Điều khoản & quy định</h4>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">
                  {selectedPlan.terms ||
                    'Áp dụng theo quy định FitHub. Không hoàn tiền sau khi gói đã được kích hoạt.'}
                </p>
                <div className="mt-6 flex gap-3">
                  <button className="btn-secondary flex-1" onClick={closeModal}>
                    Đóng
                  </button>
                  <button className="btn-primary flex-1" onClick={() => setStep('checkout')}>
                    Đăng ký gói này
                  </button>
                </div>
              </>
            )}

            {/* FR-07, UC-05: xác nhận đăng ký + thanh toán + hóa đơn tạm tính */}
            {step === 'checkout' &&
              (() => {
                const p = preview(selectedPlan)
                return (
                  <>
                    <p className="text-sm font-bold tracking-wider text-emerald-400">
                      XÁC NHẬN ĐĂNG KÝ
                    </p>
                    <h3 className="mt-1 text-xl font-bold text-white">{selectedPlan.name}</h3>

                    {/* AF-1: đang có gói ACTIVE */}
                    {hasActive && (
                      <div className="mt-4 rounded-xl border border-amber-700/60 bg-amber-950/50 p-4 text-sm text-amber-200">
                        <strong>
                          Bạn đang có gói “{membership.planName}” còn {daysLeft} ngày.
                        </strong>
                        <div className="mt-3 space-y-2 text-sm">
                          <label className="flex cursor-pointer items-start gap-2">
                            <input
                              type="radio"
                              name="mode"
                              style={{ width: 'auto' }}
                              checked={mode === 'EXTEND'}
                              onChange={() => setMode('EXTEND')}
                            />
                            <span>
                              <strong>Gia hạn (cộng dồn)</strong>: cộng thêm thời hạn và buổi PT vào
                              gói hiện tại.
                            </span>
                          </label>
                          <label className="flex cursor-pointer items-start gap-2">
                            <input
                              type="radio"
                              name="mode"
                              style={{ width: 'auto' }}
                              checked={mode === 'REPLACE'}
                              onChange={() => setMode('REPLACE')}
                            />
                            <span>
                              <strong>Đổi sang gói mới</strong>: bắt đầu từ hôm nay, thay thế gói và
                              số buổi PT còn lại.
                            </span>
                          </label>
                        </div>
                      </div>
                    )}

                    <h4 className="mt-5 text-sm font-bold text-white">Phương thức thanh toán</h4>
                    <div className="mt-2 rounded-xl border border-emerald-500 bg-emerald-500/10 p-3 text-sm">
                      <strong className="text-white">{PAYMENT_METHODS[0].label}</strong>
                      <span className="block text-sm text-slate-400">{PAYMENT_METHODS[0].hint}</span>
                    </div>

                    <h4 className="mt-5 text-sm font-bold text-white">Hóa đơn tạm tính</h4>
                    <div className="mt-2 rounded-xl border border-slate-700 bg-slate-950 p-4 text-sm">
                      {[
                        ['Gói tập', selectedPlan.name],
                        ['Thời hạn', `${selectedPlan.durationDays} ngày`],
                        ['Buổi PT được cộng', `${selectedPlan.ptSessions} buổi`],
                        ['Hiệu lực đến', fmtDate(p.endDate)],
                        ['Số buổi PT sau đăng ký', `${p.sessionsAfter} buổi`],
                      ].map(([k, v]) => (
                        <div key={k} className="flex justify-between py-1.5 text-slate-300">
                          <span className="text-slate-400">{k}</span>
                          <strong className="text-white">{v}</strong>
                        </div>
                      ))}
                      <div className="mt-2 flex justify-between border-t border-slate-700 pt-3 text-base">
                        <span className="text-slate-300">Tổng thanh toán</span>
                        <strong className="text-emerald-400">{money(selectedPlan.price)}</strong>
                      </div>
                    </div>

                    {error && (
                      <p role="alert" className="mt-3 text-sm text-rose-400">
                        ⚠️ {error}
                      </p>
                    )}

                    <div className="mt-6 flex gap-3">
                      <button
                        className="btn-secondary flex-1"
                        disabled={submitting}
                        onClick={() => {
                          setStep('detail')
                          setError('')
                        }}
                      >
                        ← Quay lại
                      </button>
                      <button
                        className="btn-primary flex-1"
                        disabled={submitting}
                        onClick={openPayConfirm}
                      >
                        Thanh toán & Xác nhận
                      </button>
                    </div>

                    {/* Popup xác nhận thanh toán bằng mật khẩu hội viên */}
                    {payConfirmOpen && (
                      <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
                        <div
                          className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl"
                          role="dialog"
                          aria-modal="true"
                          aria-labelledby="member-pay-confirm-title"
                        >
                          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                            <h3 id="member-pay-confirm-title" className="text-lg font-bold text-white">
                              Xác nhận thanh toán
                            </h3>
                            <span className="rounded border border-emerald-500/30 bg-emerald-500/20 px-2.5 py-1 font-mono-code text-xs font-bold text-emerald-300">
                              {hasActive && mode === 'EXTEND' ? 'Gia hạn' : 'Đăng ký mới'}
                            </span>
                          </div>

                          <div className="mt-4 space-y-2 rounded-xl border border-slate-800 bg-slate-950/60 p-3.5 text-sm text-slate-300">
                            <div className="flex justify-between">
                              <span className="text-slate-400">Hội viên:</span>
                              <strong className="text-white">{user?.fullName || user?.email || 'Hội viên'}</strong>
                            </div>
                            {user?.phone && (
                              <div className="flex justify-between">
                                <span className="text-slate-400">Số điện thoại:</span>
                                <span className="font-mono-code text-slate-200">{user.phone}</span>
                              </div>
                            )}
                            <div className="flex justify-between">
                              <span className="text-slate-400">Gói tập:</span>
                              <span className="font-medium text-white">{selectedPlan.name}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-400">Hiệu lực đến:</span>
                              <span className="text-white">{fmtDate(p.endDate)}</span>
                            </div>
                            <div className="flex justify-between border-t border-slate-800/80 pt-2">
                              <span className="text-slate-400">Số tiền cần thanh toán:</span>
                              <strong className="font-mono-code text-base text-emerald-400">
                                {money(selectedPlan.price)}
                              </strong>
                            </div>
                            <div className="flex justify-between text-xs text-slate-400">
                              <span>Phương thức:</span>
                              <span>{PAYMENT_METHODS[0].label}</span>
                            </div>
                          </div>

                          <form onSubmit={confirmPayment} className="mt-4">
                            <label
                              htmlFor="member-pay-password"
                              className="mb-1.5 block font-mono-code text-xs font-semibold uppercase tracking-wider text-slate-300"
                            >
                              Mật khẩu tài khoản hội viên <span className="text-rose-400">*</span>
                            </label>
                            <input
                              id="member-pay-password"
                              type="password"
                              autoFocus
                              autoComplete="current-password"
                              required
                              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                              placeholder="Nhập mật khẩu tài khoản của bạn để xác thực..."
                              value={payPassword}
                              onChange={(ev) => {
                                setPayPassword(ev.target.value)
                                setPayError('')
                              }}
                            />
                            <p className="mt-1.5 flex items-start gap-1.5 text-[11px] text-slate-400">
                              <LockIcon />
                              <span>
                                Hệ thống tạo hóa đơn chờ thu. Gói được kích hoạt sau khi bạn thanh toán tại quầy và nhân viên xác nhận đã thu.
                              </span>
                            </p>

                            {payError && (
                              <div
                                role="alert"
                                className="mt-3 rounded-xl border border-rose-500/30 bg-rose-950/50 p-3 text-xs leading-relaxed text-rose-300"
                              >
                                {payError}
                              </div>
                            )}

                            <div className="mt-6 flex justify-end gap-3">
                              <button
                                type="button"
                                className="btn-secondary px-4 py-2 text-sm"
                                disabled={submitting}
                                onClick={() => {
                                  setPayConfirmOpen(false)
                                  setPayPassword('')
                                  setPayError('')
                                }}
                              >
                                Hủy bỏ
                              </button>
                              <button
                                type="submit"
                                className="btn-primary px-4 py-2 text-sm font-medium"
                                disabled={submitting || !payPassword.trim()}
                              >
                                {submitting ? 'Đang xác thực…' : 'Xác nhận thanh toán'}
                              </button>
                            </div>
                          </form>
                        </div>
                      </div>
                    )}
                  </>
                )
              })()}

            {step === 'success' && result && (
              <div className="text-center">
                <div className="text-5xl text-emerald-400">✓</div>
                {result.purchase.status === 'PENDING' ? (
                  <>
                    <h3 className="mt-2 text-xl font-bold text-white">Đã tạo hóa đơn chờ thanh toán</h3>
                    <p className="mt-2 text-sm text-slate-300">
                      Vui lòng thanh toán tại quầy lễ tân. Gói{' '}
                      <strong className="text-white">{selectedPlan.name}</strong> sẽ được{' '}
                      {result.extended ? 'gia hạn' : 'kích hoạt'} ngay khi nhân viên xác nhận đã thu.
                    </p>
                  </>
                ) : (
                  <>
                    <h3 className="mt-2 text-xl font-bold text-white">Đăng ký thành công!</h3>
                    <p className="mt-2 text-sm text-slate-300">
                      {result.extended ? 'Đã gia hạn' : 'Đã kích hoạt'}{' '}
                      <strong className="text-white">{result.membership.planName}</strong>.
                    </p>
                  </>
                )}
                <div className="mt-4 rounded-xl border border-slate-700 bg-slate-950 p-4 text-left text-sm">
                  {[
                    ['Mã giao dịch', result.purchase.code],
                    ['Phương thức', METHOD_LABEL[result.purchase.method] || result.purchase.method],
                    ['Số tiền', money(result.purchase.amount)],
                    [
                      'Hiệu lực',
                      `${fmtDate(result.membership.startDate)} – ${fmtDate(result.membership.endDate)}`,
                    ],
                    ['Buổi PT còn lại', `${result.membership.remainingSessions} buổi`],
                  ].map(([k, v]) => (
                    <div key={k} className="flex justify-between py-1.5">
                      <span className="text-slate-400">{k}</span>
                      <strong className="text-white">{v}</strong>
                    </div>
                  ))}
                </div>
                <div className="mt-6 flex gap-3">
                  <Link to="/purchase-history" className="btn-secondary flex-1 no-underline">
                    Xem lịch sử mua hàng
                  </Link>
                  <button className="btn-primary flex-1" onClick={closeModal}>
                    Hoàn tất
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
