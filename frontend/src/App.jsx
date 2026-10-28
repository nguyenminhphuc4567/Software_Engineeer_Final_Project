import { useEffect, useState } from 'react'
import { Link, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { mockPTs } from './data/mockPTs'
import NavigateBar from './components/NavigateBar.jsx'
import LoginPage from './pages/auth/LoginPage.jsx'
import RegisterPage from './pages/auth/RegisterPage.jsx'
import PTDetail from './pages/member/PT_Detail.jsx'
import PlansPage from './pages/member/PlansPage.jsx'
import TrainingPackList from './pages/member/Training_Pack_List.jsx'
import Three_Step_Booking from './pages/member/Three_Step_Booking.jsx'
import My_Booking from './pages/member/My_Booking.jsx'
import PTBookings from './pages/PT/PT_Bookings.jsx'
import PTSchedule from './pages/PT/PT_Schedule.jsx'

function PTList() {
  const navigate = useNavigate()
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
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Đội ngũ Huấn luyện viên cá nhân (PTs)
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Đạt chuẩn quốc tế, tận tâm đồng hành trên từng buổi tập (FR-11, FR-12)
          </p>
        </div>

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
                <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed mb-4">{pt.bio}</p>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {pt.specialties.map((specialty) => (
                    <span
                      key={specialty}
                      className="text-[10px] font-semibold bg-emerald-950/60 border border-emerald-900 text-emerald-400 px-2 py-0.5 rounded-md"
                    >
                      {specialty}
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

function AppLayout() {
  const location = useLocation()
  const isAuthPage = location.pathname === '/login' || location.pathname === '/register'

  return (
    <>
      {!isAuthPage && <NavigateBar />}
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/pts" element={<PTList />} />
        <Route path="/pts/:id" element={<PTDetail />} />
        <Route path="/plans" element={<PlansPage />} />
        <Route path="/training-packs" element={<TrainingPackList />} />
        <Route path="/booking" element={<Three_Step_Booking />} />
        <Route path="/my-bookings" element={<My_Booking />} />
        <Route path="/pt/bookings" element={<PTBookings />} />
        <Route path="/pt/schedule" element={<PTSchedule />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </>
  )
}

export default function App() {
  return <AppLayout />
}
