import { useAppData } from '../../context/AppDataContext'
import { fmtDate, daysBetween, toDateStr } from '../../utils/datetime'
import { useState } from 'react'

const initialPlans = [
  {
    id: 1,
    name: 'Gói Cơ Bản (Basic)',
    price: 499000,
    durationDays: 30,
    ptSessions: 2,
    perks: ['Truy cập mọi máy tập Gym', 'Tủ đồ & phòng tắm nóng lạnh', 'Tặng 2 buổi hướng dẫn với PT'],
    terms: 'Không hoàn tiền sau kích hoạt. Kích hoạt trong vòng 7 ngày kể từ lúc thanh toán.',
  },
  {
    id: 2,
    name: 'Gói Tiêu Chuẩn (Pro)',
    price: 1299000,
    durationDays: 90,
    ptSessions: 10,
    featured: true,
    perks: ['Toàn quyền phòng Gym, Yoga, Cardio', '10 buổi tập chuyên sâu 1-1 với PT', 'Đo chỉ số InBody miễn phí hàng tháng'],
    terms: 'Được bảo lưu tối đa 14 ngày nếu có giấy bác sĩ.',
  },
  {
    id: 3,
    name: 'Gói Cao Cấp (VIP)',
    price: 3899000,
    durationDays: 365,
    ptSessions: 30,
    perks: ['Sử dụng toàn bộ dịch vụ & phòng xông hơi', '30 buổi huấn luyện cá nhân cao cấp', 'Khăn tập & nước bù khoáng miễn phí'],
    terms: 'Áp dụng toàn hệ thống FitHub trên toàn quốc.',
  },
]

function PlansPage() {
  const [selectedPlan, setSelectedPlan] = useState(null)
  const [filterDuration, setFilterDuration] = useState('ALL')

  // Gói tập hiện tại của Member (FR-08, FR-09)
    const { membership, plans: sharedPlans } = useAppData()
    const plans = sharedPlans?.length ? sharedPlans : initialPlans
    const todayStr = toDateStr(new Date())
    const currentMembership = {
      planName: membership.planName,
      status: membership.endDate < todayStr ? 'EXPIRED' : membership.status, // ACTIVE, EXPIRED, CANCELLED
      startDate: fmtDate(membership.startDate),
      endDate: fmtDate(membership.endDate),
      daysRemaining: Math.max(0, daysBetween(todayStr, membership.endDate)),
      remainingSessions: membership.remainingSessions,
      totalSessions: membership.totalSessions,
  }

  const filteredPlans = plans.filter((p) => p.status !== 'INACTIVE').filter((p) => {
    if (filterDuration === '30') return p.durationDays === 30
    if (filterDuration === '90') return p.durationDays === 90
    if (filterDuration === '365') return p.durationDays === 365
    return true
  })

  return (
    <div className="page-container member-page member-plans">
      {/* FR-08, FR-09: Thẻ thông tin gói hiện tại */}
      {currentMembership && (
        <div className="membership-banner">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <h3 style={{ margin: 0, fontSize: '20px' }}>{currentMembership.planName}</h3>
              <span className={`badge badge-${currentMembership.status.toLowerCase()}`}>
                {currentMembership.status}
              </span>
            </div>
            <p style={{ margin: '8px 0 0 0', opacity: 0.9, fontSize: '13px' }}>
              Hiệu lực: {currentMembership.startDate} - {currentMembership.endDate} (Còn {currentMembership.daysRemaining} ngày)
            </p>
            <div className="progress-bar-container">
              <div
                className="progress-bar-fill"
                style={{ width: `${(currentMembership.remainingSessions / currentMembership.totalSessions) * 100}%` }}
              ></div>
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '28px', fontWeight: 800 }}>{currentMembership.remainingSessions}</div>
            <div style={{ fontSize: '12px', opacity: 0.8 }}>Buổi PT khả dụng</div>
          </div>
        </div>
      )}

      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <div>
          <h2>Các gói tập Membership</h2>
          <p>Lựa chọn gói tập phù hợp để bắt đầu lộ trình rèn luyện sức khỏe</p>
        </div>

        {/* FR-05: Lọc theo thời hạn */}
        <div>
          <select
            value={filterDuration}
            onChange={(e) => setFilterDuration(e.target.value)}
            style={{ padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
          >
            <option value="ALL">Tất cả thời hạn</option>
            <option value="30">1 Tháng (30 ngày)</option>
            <option value="90">3 Tháng (90 ngày)</option>
            <option value="365">1 Năm (365 ngày)</option>
          </select>
        </div>
      </div>

      {/* FR-05: Lưới danh sách gói tập */}
      <div className="plans-grid">
        {filteredPlans.map((plan) => (
          <div key={plan.id} className={`plan-card ${plan.featured ? 'featured' : ''}`}>
            {plan.featured && (
              <span style={{ position: 'absolute', top: -12, right: 20, background: '#2e7d32', color: '#fff', fontSize: '11px', fontWeight: 700, padding: '3px 10px', borderRadius: '999px' }}>
                PHỔ BIẾN NHẤT
              </span>
            )}
            <h3 style={{ margin: '0', fontSize: '18px' }}>{plan.name}</h3>
            <div className="plan-price">
              {plan.price.toLocaleString('vi-VN')} ₫
              <span style={{ fontSize: '13px', fontWeight: 400, color: '#64748b' }}> / {plan.durationDays} ngày</span>
            </div>

            <ul className="plan-perks">
              {(plan.perks || [plan.description || 'Quyền lợi theo gói']).map((perk, i) => (
                <li key={i}>
                  <span style={{ color: '#2e7d32', fontWeight: 'bold' }}>✓</span> {perk}
                </li>
              ))}
            </ul>

            <button
              className="btn-primary"
              style={{ marginTop: 'auto' }}
              onClick={() => setSelectedPlan(plan)}
            >
              Xem chi tiết & Đăng ký
            </button>
          </div>
        ))}
      </div>

      {/* FR-06, FR-07: Popup chi tiết & Hóa đơn tạm tính */}
      {selectedPlan && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3>Chi tiết {selectedPlan.name}</h3>
            <p style={{ fontSize: '18px', fontWeight: 700, color: '#2e7d32' }}>
              {selectedPlan.price.toLocaleString('vi-VN')} ₫
            </p>
            <h4 style={{ margin: '14px 0 6px 0', fontSize: '14px' }}>Quyền lợi đầy đủ:</h4>
            <ul style={{ paddingLeft: '20px', margin: 0, color: '#475569' }}>
              {(selectedPlan.perks || [selectedPlan.description || 'Quyền lợi theo gói']).map((p, idx) => (
                <li key={idx} style={{ marginBottom: '4px' }}>{p}</li>
              ))}
            </ul>
            <h4 style={{ margin: '14px 0 6px 0', fontSize: '14px' }}>Điều khoản & Quy định:</h4>
            <p style={{ fontSize: '12px', color: '#64748b', margin: 0 }}>{selectedPlan.terms || 'Áp dụng theo quy định FitHub.'}</p>

            <div style={{ marginTop: '20px', padding: '12px', background: '#f8fafc', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                <span>Thời hạn gói:</span>
                <strong>{selectedPlan.durationDays} ngày</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginTop: '4px' }}>
                <span>Số buổi PT đính kèm:</span>
                <strong>{selectedPlan.ptSessions} buổi</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px', marginTop: '6px', paddingTop: '6px', borderTop: '1px solid #cbd5e1' }}>
                <span>Tổng tiền tạm tính:</span>
                <strong style={{ color: '#2e7d32' }}>{selectedPlan.price.toLocaleString('vi-VN')} ₫</strong>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
              <button className="btn-secondary" style={{ flex: 1 }} onClick={() => setSelectedPlan(null)}>
                Đóng
              </button>
              <button
                className="btn-primary"
                style={{ flex: 1 }}
                onClick={() => {
                  alert(`Đăng ký thành công ${selectedPlan.name}! Giao dịch ghi nhận tại quầy theo phiên bản 1.`);
                  setSelectedPlan(null);
                }}
              >
                Xác nhận đăng ký
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default PlansPage
