import { useMemo, useState } from 'react'
import { useMembership } from '../../context/MembershipContext'
import { fmtDate } from '../../utils/datetime'
import '../../styles/fithub-improvements.css'

const money = (value) => `${Number(value || 0).toLocaleString('vi-VN')} ₫`
const statusText = { PAID: 'Đã thanh toán', PENDING: 'Chờ thanh toán', REFUNDED: 'Đã hoàn tiền' }
// Xanh lá = đã thanh toán, vàng = chờ thanh toán, đỏ = đã hoàn tiền (màu định nghĩa trong styles/theme.css)
const statusClass = {
  PAID: 'status-chip--paid',
  PENDING: 'status-chip--pending',
  REFUNDED: 'status-chip--refunded',
}
const methodText = {
  CASH: 'Tiền mặt tại quầy',
  TRANSFER: 'Chuyển khoản ngân hàng',
  SIMULATED: 'Thẻ / Ví điện tử (giả lập)',
}
const planStatus = { ACTIVE: 'Đang hoạt động', EXPIRED: 'Hết hạn', CANCELLED: 'Đã hủy' }

export default function PurchaseHistory() {
  const { purchases, membership, state, error, refresh } = useMembership()
  const [filter, setFilter] = useState('ALL')
  const mine = useMemo(
    () => [...purchases].sort((a, b) => Number(b.id) - Number(a.id)),
    [purchases],
  )
  const totalSpent = mine
    .filter((p) => p.status === 'PAID')
    .reduce((sum, p) => sum + Number(p.amount || 0), 0)
  const remainingDays = membership?.status === 'ACTIVE' ? membership.daysRemaining : 0
  const visible = mine.filter((p) => filter === 'ALL' || p.status === filter)

  return (
    <main className="fb-page purchase-history-page">
      <div className="fb-shell">
        <header className="fb-page-header">
          <div>
            <p className="fb-eyebrow">
              MEMBER SPACE <span>•</span> TÀI CHÍNH
            </p>
            <h1>Lịch sử mua hàng</h1>
            <p className="fb-subtitle">
              Theo dõi các giao dịch, số tiền đã thanh toán và thời hạn tập luyện.
            </p>
          </div>
          <span className="fb-header-mark">₫</span>
        </header>

        {state === 'loading' && !membership && !purchases.length && (
          <p role="status" className="py-10 text-center text-sm text-slate-400">
            Đang tải lịch sử giao dịch…
          </p>
        )}
        {state === 'error' && (
          <div
            role="alert"
            className="mt-5 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-300"
          >
            ⚠️ {error}{' '}
            <button className="fb-button" style={{ marginLeft: 12 }} onClick={refresh}>
              Thử lại
            </button>
          </div>
        )}

        <section className="grid gap-4 md:grid-cols-3" style={{ marginTop: 22 }}>
          <article className="rounded-2xl border border-emerald-900 bg-gradient-to-br from-emerald-950 to-slate-900 p-5">
            <p className="text-sm font-bold tracking-wider text-emerald-300">
              TỔNG CHI TIÊU ĐÃ THANH TOÁN
            </p>
            <strong className="mt-3 block text-3xl font-black text-white">
              {money(totalSpent)}
            </strong>
            <p className="mt-2 text-sm text-emerald-100/70">
              Không tính giao dịch chờ thanh toán hoặc đã hoàn tiền
            </p>
          </article>
          <article className="rounded-2xl border border-slate-700 bg-slate-900 p-5">
            <p className="text-sm font-bold tracking-wider text-slate-400">GÓI ĐANG SỬ DỤNG</p>
            <strong className="mt-3 block text-xl font-bold text-white">
              {membership?.planName || 'Chưa có gói'}
            </strong>
            <p className="mt-2 text-sm text-slate-300">
              {membership ? planStatus[membership.status] || membership.status : 'Chưa đăng ký'}
            </p>
          </article>
          <article className="rounded-2xl border border-slate-700 bg-slate-900 p-5">
            <p className="text-sm font-bold tracking-wider text-slate-400">THỜI HẠN CÒN LẠI</p>
            <strong className="mt-3 block text-3xl font-black text-emerald-300">
              {remainingDays} ngày
            </strong>
            <p className="mt-2 text-sm text-slate-300">
              {membership
                ? `${membership.status === 'ACTIVE' ? 'Hết hạn' : 'Đã hết hạn'}: ${fmtDate(membership.endDate)}`
                : 'Chưa có gói'}
            </p>
          </article>
        </section>

        <section className="mt-6 rounded-2xl border border-slate-700 bg-slate-900 p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-white">Các giao dịch của bạn</h2>
              <p className="mt-1 text-sm text-slate-400">{mine.length} giao dịch được ghi nhận</p>
            </div>
            <select
              className="rounded-xl border border-slate-600 bg-slate-800 px-3 py-2 text-sm text-white"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              aria-label="Lọc theo trạng thái"
            >
              <option value="ALL">Tất cả trạng thái</option>
              <option value="PAID">Đã thanh toán</option>
              <option value="PENDING">Chờ thanh toán</option>
              <option value="REFUNDED">Đã hoàn tiền</option>
            </select>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[650px] text-left text-sm text-slate-200">
              <thead>
                <tr className="border-b border-slate-700 text-sm text-slate-400">
                  <th className="p-3">Mã giao dịch</th>
                  <th>Dịch vụ</th>
                  <th>Ngày</th>
                  <th>Phương thức</th>
                  <th>Số tiền</th>
                  <th>Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((p) => (
                  <tr key={p.id} className="border-b border-slate-800">
                    <td className="p-3 font-mono text-sm">{p.code}</td>
                    <td>{p.itemName}</td>
                    <td>{p.paidAt ? fmtDate(p.paidAt) : 'Chờ xác nhận'}</td>
                    <td>{methodText[p.method] || p.method}</td>
                    <td className="font-semibold">{money(p.amount)}</td>
                    <td>
                      <span className={`status-chip ${statusClass[p.status] || ''}`}>
                        {statusText[p.status] || p.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!visible.length && state !== 'loading' && (
              <p className="py-10 text-center text-sm text-slate-400">Chưa có giao dịch phù hợp.</p>
            )}
          </div>
        </section>
      </div>
    </main>
  )
}
