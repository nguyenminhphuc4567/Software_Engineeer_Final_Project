import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

export const mockPTs = [
  {
    id: 1,
    name: 'Nguyễn Chí Nguyên',
    avatar: 'https://images.unsplash.com/photo-1567013127542-490d757e51fc?w=200&h=200&fit=crop',
    rating: 4.9,
    reviewsCount: 128,
    experience: 6,
    gender: 'MALE',
    specialties: ['Gym', 'Strength', 'Tăng cơ'],
    price: 350000,
    bio: 'Chứng chỉ CPT NASM quốc tế. Chuyên gia xây dựng giáo án thể hình và tăng cơ giảm mỡ.',
  },
  {
    id: 2,
    name: 'Lê Hoàng Yến',
    avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=200&h=200&fit=crop',
    rating: 4.8,
    reviewsCount: 94,
    experience: 5,
    gender: 'FEMALE',
    specialties: ['Yoga', 'Pilates', 'Cardio'],
    price: 300000,
    bio: 'Huấn luyện viên Yoga 500h Yoga Alliance. Phục hồi cột sống và cải thiện sự dẻo dai.',
  },
  {
    id: 3,
    name: 'Trần Quốc Bảo',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&h=200&fit=crop',
    rating: 4.9,
    reviewsCount: 110,
    experience: 8,
    gender: 'MALE',
    specialties: ['HIIT', 'Cardio', 'Giảm cân'],
    price: 400000,
    bio: 'Cựu vận động viên điền kinh. Tập trung vào sức bền tim mạch và giảm mỡ tốc độ cao.',
  },
]

function PT_List() {
  const navigate = useNavigate()
  const [searchTerm, setSearchTerm] = useState('')
  const [specialtyFilter, setSpecialtyFilter] = useState('ALL')
  const [genderFilter, setGenderFilter] = useState('ALL')

  const filteredPTs = mockPTs.filter((pt) => {
    const matchSearch = pt.name.toLowerCase().includes(searchTerm.toLowerCase())
    const matchSpecialty = specialtyFilter === 'ALL' || pt.specialties.includes(specialtyFilter)
    const matchGender = genderFilter === 'ALL' || pt.gender === genderFilter
    return matchSearch && matchSpecialty && matchGender
  })

  return (
    <div className="page-container">
      <div className="page-header">
        <h2>Đội ngũ Huấn luyện viên (Personal Trainers)</h2>
        <p>Tìm kiếm HLV chuyên nghiệp phù hợp với mục tiêu thể lực của bạn</p>
      </div>

      {/* FR-12: Thanh tìm kiếm & bộ lọc */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', marginBottom: '24px' }}>
        <input
          type="text"
          placeholder="🔍 Tìm theo tên HLV..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          style={{ flex: 1, minWidth: '220px', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
        />

        <select
          value={specialtyFilter}
          onChange={(e) => setSpecialtyFilter(e.target.value)}
          style={{ padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
        >
          <option value="ALL">Mọi chuyên môn</option>
          <option value="Gym">Gym</option>
          <option value="Yoga">Yoga</option>
          <option value="Cardio">Cardio</option>
          <option value="HIIT">HIIT</option>
        </select>

        <select
          value={genderFilter}
          onChange={(e) => setGenderFilter(e.target.value)}
          style={{ padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
        >
          <option value="ALL">Tất cả giới tính</option>
          <option value="MALE">Nam</option>
          <option value="FEMALE">Nữ</option>
        </select>
      </div>

      {/* FR-11: Lưới thẻ PT */}
      <div className="pt-grid">
        {filteredPTs.map((pt) => (
          <div key={pt.id} className="pt-card">
            <div className="pt-card-header">
              <img src={pt.avatar} alt={pt.name} className="pt-avatar" />
              <h3 style={{ margin: '0 0 4px 0', fontSize: '16px' }}>{pt.name}</h3>
              <div className="pt-rating">★ {pt.rating} ({pt.reviewsCount})</div>
              <p style={{ margin: '6px 0', fontSize: '12px', color: '#64748b' }}>
                Kinh nghiệm: <strong>{pt.experience} năm</strong>
              </p>

              <div className="tag-list">
                {pt.specialties.map((tag, idx) => (
                  <span key={idx} className="tag">{tag}</span>
                ))}
              </div>
            </div>

            <div className="pt-card-footer">
              <Link to={`/pts/${pt.id}`} className="btn-secondary" style={{ flex: 1, textAlign: 'center', textDecoration: 'none' }}>
                Chi tiết
              </Link>
              <button
                className="btn-primary"
                style={{ flex: 1 }}
                onClick={() => navigate('/booking', { state: { selectedPtId: pt.id } })}
              >
                Đặt lịch
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default PT_List
