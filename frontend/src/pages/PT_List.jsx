import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'

export const mockPTs = [
  {
    id: 1,
    name: 'Nguyễn Chí Nguyên',
    avatar: 'https://images.unsplash.com/photo-1567013127542-490d757e51fc?w=300&h=300&fit=crop',
    rating: 4.9,
    reviewsCount: 128,
    experience: 6,
    gender: 'MALE',
    specialties: ['Gym', 'Strength', 'Tăng cơ'],
    price: 350000,
    bio: 'Chứng chỉ CPT NASM quốc tế. Chuyên gia xây dựng giáo án thể hình và tăng cơ giảm mỡ chuẩn khoa học.',
  },
  {
    id: 2,
    name: 'Lê Hoàng Yến',
    avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=300&h=300&fit=crop',
    rating: 4.8,
    reviewsCount: 94,
    experience: 5,
    gender: 'FEMALE',
    specialties: ['Yoga', 'Pilates', 'Cardio'],
    price: 300000,
    bio: 'Huấn luyện viên Yoga 500h Yoga Alliance. Phục hồi chức năng cột sống và cải thiện độ dẻo dai cơ thể.',
  },
  {
    id: 3,
    name: 'Trần Quốc Bảo',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&h=300&fit=crop',
    rating: 4.9,
    reviewsCount: 110,
    experience: 8,
    gender: 'MALE',
    specialties: ['HIIT', 'Cardio', 'Giảm cân'],
    price: 400000,
    bio: 'Cựu vận động viên điền kinh. Tập trung vào sức bền tim mạch, cải thiện trao đổi chất và đốt mỡ cao tốc.',
  },
]

export default function PTList() {
  const navigate = useNavigate()

  // FR-16: Lưu và phục hồi bộ lọc gần nhất
  const savedFilter = JSON.parse(localStorage.getItem('fithub_pt_filter') || '{}')
  const [searchTerm, setSearchTerm] = useState(savedFilter.search || '')
  const [specialtyFilter, setSpecialtyFilter] = useState(savedFilter.specialty || 'ALL')
  const [genderFilter, setGenderFilter] = useState(savedFilter.gender || 'ALL')

  useEffect(() => {
    localStorage.setItem(
      'fithub_pt_filter',
      JSON.stringify({ search: searchTerm, specialty: specialtyFilter, gender: genderFilter })
    )
  }, [searchTerm, specialtyFilter, genderFilter])

  const filteredPTs = mockPTs.filter((pt) => {
    const matchSearch = pt.name.toLowerCase().includes(searchTerm.toLowerCase())
    const matchSpecialty = specialtyFilter === 'ALL' || pt.specialties.includes(specialtyFilter)
    const matchGender = genderFilter === 'ALL' || pt.gender === genderFilter
    return matchSearch && matchSpecialty && matchGender
  })

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 py-10 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto space-y-8">
        
        {/* Header */}
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Đội ngũ Huấn luyện viên cá nhân (PTs)
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Đạt chuẩn quốc tế, tận tâm đồng hành trên từng buổi tập (FR-11, FR-12)
          </p>
        </div>

        {/* Search & Filter Bar (FR-12 & FR-16) */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-wrap gap-3 items-center shadow-lg">
          <div className="flex-1 min-w-[240px]">
            <input
              type="text"
              placeholder="🔍 Tìm theo tên Huấn luyện viên..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="flex gap-2 flex-wrap">
            <select
              value={specialtyFilter}
              onChange={(e) => setSpecialtyFilter(e.target.value)}
              className="bg-slate-950 border border-slate-800 text-xs text-slate-300 rounded-xl px-3.5 py-2.5 focus:outline-none focus:border-emerald-500"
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
              className="bg-slate-950 border border-slate-800 text-xs text-slate-300 rounded-xl px-3.5 py-2.5 focus:outline-none focus:border-emerald-500"
            >
              <option value="ALL">Tất cả giới tính</option>
              <option value="MALE">Nam</option>
              <option value="FEMALE">Nữ</option>
            </select>

            {(searchTerm || specialtyFilter !== 'ALL' || genderFilter !== 'ALL') && (
              <button
                onClick={() => {
                  setSearchTerm('')
                  setSpecialtyFilter('ALL')
                  setGenderFilter('ALL')
                }}
                className="text-xs text-slate-400 hover:text-white px-2 py-1"
              >
                Đặt lại lọc
              </button>
            )}
          </div>
        </div>

        {/* Lưới Card PT (FR-11) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {filteredPTs.map((pt) => (
            <div
              key={pt.id}
              className="bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-2xl overflow-hidden shadow-xl flex flex-col justify-between transition-transform duration-200 hover:-translate-y-1"
            >
              <div className="p-6">
                <div className="flex items-center gap-4 mb-4">
                  <img
                    src={pt.avatar}
                    alt={pt.name}
                    className="w-16 h-16 rounded-2xl object-cover border-2 border-emerald-500/30"
                  />
                  <div>
                    <h3 className="font-bold text-base text-white">{pt.name}</h3>
                    <div className="flex items-center gap-1.5 text-xs text-amber-400 mt-0.5">
                      <span>★ {pt.rating}</span>
                      <span className="text-slate-500">({pt.reviewsCount} nhận xét)</span>
                    </div>
                    <span className="text-[11px] text-slate-400 block mt-0.5">
                      Kinh nghiệm: <strong>{pt.experience} năm</strong>
                    </span>
                  </div>
                </div>

                <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed mb-4">
                  {pt.bio}
                </p>

                <div className="flex flex-wrap gap-1.5 mb-2">
                  {pt.specialties.map((s) => (
                    <span
                      key={s}
                      className="text-[10px] font-semibold bg-emerald-950/60 border border-emerald-900 text-emerald-400 px-2 py-0.5 rounded-md"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              </div>

              <div className="p-4 bg-slate-950/60 border-t border-slate-800/80 flex gap-2.5">
                <Link
                  to={`/pts/${pt.id}`}
                  className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold text-center transition"
                >
                  Xem chi tiết
                </Link>
                <button
                  onClick={() => navigate('/booking', { state: { selectedPtId: pt.id } })}
                  className="flex-1 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold shadow-md shadow-emerald-500/20 transition"
                >
                  Đặt lịch ngay
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
