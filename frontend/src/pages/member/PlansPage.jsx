import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useMembership } from '../../context/MembershipContext'
import { useAppData } from '../../context/AppDataContext'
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

// Thanh toán chưa tích hợp cổng thật: ghi nhận thủ công tại quầy hoặc giả lập (SRS mục 2.2)
const PAYMENT_METHODS = [
  {
    id: 'CASH',
    label: 'Tiền mặt tại quầy',
    hint: 'Thanh toán trực tiếp tại quầy lễ tân, nhân viên ghi nhận giao dịch.',
  },
  {
    id: 'TRANSFER',
    label: 'Chuyển khoản ngân hàng',
    hint: 'Chuyển khoản theo thông tin quầy cung cấp, ghi nhận thủ công.',
  },
  {
    id: 'SIMULATED',
    label: 'Thẻ / Ví điện tử (giả lập)',
    hint: 'Mô phỏng thanh toán trực tuyến, chưa kết nối cổng thanh toán thật.',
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

const METHOD_LABEL = Object.fromEntries(PAYMENT_METHODS.map((m) => [m.id, m.label]))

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
  const [method, setMethod] = useState(PAYMENT_METHODS[0].id)
  const [simulateFail, _setSimulateFail] = useState(false)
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
    setMethod(PAYMENT_METHODS[0].id)
    setMode('EXTEND')
    setError('')
    setResult(null)
  }
  const closeModal = () => setSelectedPlan(null)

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

  const confirmPayment = async () => {
    if (submitting) return
    setSubmitting(true)
    setError('')
    const res = await registerMembership(selectedPlan.id, method, {
      mode: hasActive ? mode : 'REPLACE',
      simulateFailure: method === 'SIMULATED' ? simulateFail : false,
    })
    setSubmitting(false)
    if (!res.ok) {
      setError(res.message)
      return
    }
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
                    <div className="mt-2 space-y-2">
                      {PAYMENT_METHODS.map((m) => (
                        <label
                          key={m.id}
                          className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-sm transition ${method === m.id ? 'border-emerald-500 bg-emerald-500/10' : 'border-slate-700 hover:border-slate-500'}`}
                        >
                          <input
                            type="radio"
                            name="method"
                            style={{ width: 'auto', marginTop: 3 }}
                            checked={method === m.id}
                            onChange={() => setMethod(m.id)}
                          />
                          <span>
                            <strong className="text-white">{m.label}</strong>
                            <span className="block text-sm text-slate-400">{m.hint}</span>
                          </span>
                        </label>
                      ))}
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
                        onClick={confirmPayment}
                      >
                        {submitting ? 'Đang xử lý…' : 'Thanh toán & Xác nhận'}
                      </button>
                    </div>
                  </>
                )
              })()}

            {step === 'success' && result && (
              <div className="text-center">
                <div className="text-5xl text-emerald-400">✓</div>
                <h3 className="mt-2 text-xl font-bold text-white">Đăng ký thành công!</h3>
                <p className="mt-2 text-sm text-slate-300">
                  {result.extended ? 'Đã gia hạn' : 'Đã kích hoạt'}{' '}
                  <strong className="text-white">{result.membership.planName}</strong>.
                </p>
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
