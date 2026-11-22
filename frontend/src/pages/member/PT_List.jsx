import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../../services/http'
import PtImage from '../../components/PtImage'

const mapPt = (pt) => ({ ...pt, name: pt.fullName, experience: pt.experienceYears })

export default function PTList() {
  const navigate = useNavigate()
  const [pts, setPts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filters, setFilters] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('ptFilter') || '{}')
      return { search: saved.search || '', specialty: saved.specialty || 'ALL', price: saved.price || 'ALL' }
    } catch {
      return { search: '', specialty: 'ALL', price: 'ALL' }
    }
  })
  const { search, specialty } = filters

  useEffect(() => {
    localStorage.setItem('ptFilter', JSON.stringify(filters))
  }, [filters])

  useEffect(() => {
    const controller = new AbortController()
    api.pts({ page: 0, size: 50 }, controller.signal)
      .then((rows) => { setPts((rows || []).map(mapPt)); setError('') })
      .catch((e) => { if (e.name !== 'AbortError') setError(e.message) })
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [])

  const allSpecialties = [...new Set(pts.flatMap((p) => p.specialties || []))]
  const list = pts.filter((p) => {
    const matchName = p.name.toLowerCase().includes(search.toLowerCase())
    const matchSpec = specialty === 'ALL' || p.specialties.includes(specialty)
    const matchPrice = filters.price === 'ALL' || (filters.price === 'under300' ? p.price <= 300000 : filters.price === '300to350' ? p.price > 300000 && p.price <= 350000 : p.price > 350000)
    return matchName && matchSpec && matchPrice
  })

  return (
    <div className="page-container pt-page pt-directory">
      <div className="page-header pt-directory-heading">
        <div><p className="fb-eyebrow">TÌM NGƯỜI ĐỒNG HÀNH</p><h2>Huấn luyện viên phù hợp với bạn</h2><p>Chọn chuyên môn, xem hồ sơ và tìm khung giờ phù hợp với mục tiêu tập luyện.</p></div>
        <span className="pt-result-total"><strong>{list.length}</strong><span>huấn luyện viên</span></span>
      </div>

      <div className="pt-directory-filters">
        <label className="pt-search-field"><span aria-hidden="true">⌕</span><input type="search" placeholder="Tìm theo tên huấn luyện viên" value={search} onChange={(e) => setFilters((current) => ({ ...current, search: e.target.value }))} /></label>
        <label className="pt-filter-select"><span>Chuyên môn</span><select value={specialty} onChange={(e) => setFilters((current) => ({ ...current, specialty: e.target.value }))}>
          <option value="ALL">Tất cả chuyên môn</option>{allSpecialties.map((s) => <option key={s} value={s}>{s}</option>)}
        </select></label>
        <label className="pt-filter-select"><span>Mức giá / buổi</span><select value={filters.price} onChange={(e) => setFilters((current) => ({ ...current, price: e.target.value }))}>
          <option value="ALL">Tất cả mức giá</option><option value="under300">Đến 300.000 ₫</option><option value="300to350">300.000 – 350.000 ₫</option><option value="over350">Trên 350.000 ₫</option>
        </select></label>
      </div>

      {loading ? <p className="pt-directory-empty">Đang tải danh sách huấn luyện viên…</p> : error ? <div className="pt-directory-empty" role="alert"><h3>Không tải được danh sách HLV</h3><p>{error}</p><button className="btn-secondary" onClick={() => window.location.reload()}>Thử lại</button></div> : list.length === 0 ? (
        <div className="pt-directory-empty"><span>⌕</span><h3>Chưa tìm thấy huấn luyện viên phù hợp</h3><p>Thử đổi từ khóa hoặc bộ lọc để xem thêm lựa chọn.</p><button className="btn-secondary" onClick={() => setFilters({ search: '', specialty: 'ALL', price: 'ALL' })}>Xóa bộ lọc</button></div>
      ) : (
        <div className="pt-directory-grid">
          {list.map((pt) => (
            <article key={pt.id} className="pt-directory-card">
              <div className="pt-card-cover"><PtImage src={pt.avatar} alt={pt.name} className="pt-cover-photo" /><span className="pt-card-rating">★ {pt.rating} <small>({pt.reviewsCount})</small></span></div>
              <div className="pt-card-body"><div className="pt-card-title"><div><p className="fb-eyebrow">PERSONAL TRAINER</p><h3>{pt.name}</h3></div><span className="pt-card-experience">{pt.experience}+ năm<br />kinh nghiệm</span></div>
                <div className="pt-card-tags">{pt.specialties.map((tag) => <span key={tag}>{tag}</span>)}</div>
                <p className="pt-card-bio">{pt.bio}</p>
                <div className="pt-card-footer"><div><strong>{Number(pt.price).toLocaleString('vi-VN')} ₫</strong><span>/ buổi</span></div><div className="pt-card-actions"><Link to={`/pts/${pt.id}`} className="pt-profile-link">Hồ sơ <span aria-hidden="true">↗</span></Link><button className="btn-primary" onClick={() => navigate('/booking', { state: { selectedPtId: pt.id } })}>Đặt lịch</button></div></div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
