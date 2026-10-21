import { useParams, useNavigate, Link } from 'react-router-dom'
import { mockPTs } from './PT_List'

function PT_Detail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const pt = mockPTs.find((item) => item.id === Number(id)) || mockPTs[0]

  return (
    <div className="page-container">
      <Link to="/pts" style={{ display: 'inline-block', marginBottom: '16px', color: '#2e7d32', textDecoration: 'none', fontWeight: 600 }}>
        ← Quay lại danh sách HLV
      </Link>

      <div style={{ background: '#fff', padding: '32px', borderRadius: '12px', border: '1px solid #e2e8f0', display: 'flex', gap: '32px', flexWrap: 'wrap' }}>
        <div style={{ textAlign: 'center', minWidth: '200px' }}>
          <img src={pt.avatar} alt={pt.name} style={{ width: '150px', height: '150px', borderRadius: '50%', objectFit: 'cover' }} />
          <h2 style={{ margin: '12px 0 4px 0' }}>{pt.name}</h2>
          <div style={{ color: '#f59e0b', fontWeight: 700 }}>★ {pt.rating} ({pt.reviewsCount} đánh giá)</div>
          <div style={{ marginTop: '16px' }}>
            <button
              className="btn-primary"
              style={{ width: '100%', padding: '12px' }}
              onClick={() => navigate('/booking', { state: { selectedPtId: pt.id } })}
            >
              Đặt lịch ngay với PT này
            </button>
          </div>
        </div>

        <div style={{ flex: 1, minWidth: '280px' }}>
          <h3 style={{ marginTop: 0 }}>Tiểu sử & Chuyên môn</h3>
          <p style={{ color: '#475569', fontSize: '14px', lineHeight: 1.6 }}>{pt.bio}</p>

          <h4 style={{ margin: '20px 0 8px 0' }}>Bằng cấp & Chứng chỉ minh chứng (FR-13):</h4>
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            <span style={{ padding: '6px 12px', background: '#ecfdf5', color: '#047857', border: '1px solid #a7f3d0', borderRadius: '6px', fontSize: '12px', fontWeight: 600 }}>
              ✓ NASM Certified Personal Trainer (CPT)
            </span>
            <span style={{ padding: '6px 12px', background: '#ecfdf5', color: '#047857', border: '1px solid #a7f3d0', borderRadius: '6px', fontSize: '12px', fontWeight: 600 }}>
              ✓ Chứng nhận Sơ cấp cứu CPR/AED Quốc tế
            </span>
            <span style={{ padding: '6px 12px', background: '#ecfdf5', color: '#047857', border: '1px solid #a7f3d0', borderRadius: '6px', fontSize: '12px', fontWeight: 600 }}>
              ✓ Chứng nhận Dinh dưỡng Thể hình ACSM
            </span>
          </div>

          <h4 style={{ margin: '20px 0 8px 0' }}>Video / Hình ảnh tập luyện mẫu:</h4>
          <div style={{ background: '#f1f5f9', height: '180px', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#64748b' }}>
            ▶ Video hướng dẫn Squat & Deadlift chuẩn form (Đang tải...)
          </div>
        </div>
      </div>
    </div>
  )
}

export default PT_Detail
