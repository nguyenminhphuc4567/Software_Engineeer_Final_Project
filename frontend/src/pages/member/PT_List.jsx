import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { mockPTs } from '../../data/mockPTs'

export default function PTList() {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [specialty, setSpecialty] = useState('ALL')

  // FR-16: lưu bộ lọc gần nhất
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('ptFilter') || '{}')
      if (saved.search) setSearch(saved.search)
      if (saved.specialty) setSpecialty(saved.specialty)
    } catch {
      /* bỏ qua */
    }
  }, [])

  useEffect(() => {
    localStorage.setItem('ptFilter', JSON.stringify({ search, specialty }))
  }, [search, specialty])

  const allSpecialties = [...new Set(mockPTs.flatMap((p) => p.specialties))]

  const list = mockPTs.filter((p) => {
    const matchName = p.name.toLowerCase().includes(search.toLowerCase())
    const matchSpec = specialty === 'ALL' || p.specialties.includes(specialty)
    return matchName && matchSpec
  })

  return (
    <div className="page-container">
      <div className="page-header">
        <h2>Danh sách Huấn luyện viên</h2>
        <p>Tìm HLV phù hợp với mục tiêu tập luyện của bạn.</p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <input
          type="text"
          placeholder="🔍 Tìm theo tên HLV..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ maxWidth: '300px' }}
        />
        <select
          value={specialty}
          onChange={(e) => setSpecialty(e.target.value)}
          style={{ maxWidth: '220px' }}
        >
          <option value="ALL">Tất cả chuyên môn</option>
          {allSpecialties.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      {list.length === 0 ? (
        <div className="text-center py-16 bg-slate-900/50 rounded-2xl border border-slate-800 text-slate-400">
          Không tìm thấy HLV phù hợp. Hãy thử đổi bộ lọc.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((pt) => (
            <div key={pt.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col gap-3">
              <div className="flex items-center gap-4">
                <img src={pt.avatar} alt={pt.name} className="w-16 h-16 rounded-xl object-cover" />
                <div>
                  <h3 className="text-lg font-bold text-white">{pt.name}</h3>
                  <div className="text-amber-400 font-bold text-sm">★ {pt.rating}</div>
                </div>
              </div>
              <div className="text-xs text-slate-400">
                {pt.specialties.join(', ')} | Kinh nghiệm: {pt.experience} năm
              </div>
              <div className="flex gap-3 mt-auto">
                <Link to={`/pts/${pt.id}`} className="btn-secondary no-underline">Xem chi tiết</Link>
                <button
                  className="btn-primary"
                  onClick={() => navigate('/booking', { state: { selectedPtId: pt.id } })}
                >
                  Đặt lịch
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}