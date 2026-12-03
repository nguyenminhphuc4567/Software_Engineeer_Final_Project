import { useNavigate } from 'react-router-dom'

const trainingPacks = [
  {
    id: 'PACK-01',
    title: 'Gói Chuyển Hóa Cơ Thể 30 Ngày (Fat Loss Express)',
    durationWeeks: 4,
    sessions: 12,
    target: 'Giảm 3–5kg mỡ thừa, cải thiện VO2 Max tim mạch',
    price: 3600000,
    tags: ['HIIT', 'Cardio', 'Dinh dưỡng'],
  },
  {
    id: 'PACK-02',
    title: 'Gói Tăng Cơ Chuyên Sâu (Hypertrophy Master)',
    durationWeeks: 8,
    sessions: 24,
    target: 'Tăng 2–4kg khối lượng cơ nạc, tối ưu hóa form tập ngực/lưng/chân',
    price: 6800000,
    featured: true,
    tags: ['Strength', 'Gym', 'Bulking'],
  },
  {
    id: 'PACK-03',
    title: 'Gói Phục Hồi & Trị Liệu Cột Sống (Posture Rehab)',
    durationWeeks: 6,
    sessions: 18,
    target: 'Khắc phục gù lưng, đau mỏi thắt lưng dân văn phòng cùng chuyên gia',
    price: 5400000,
    tags: ['Pilates', 'Yoga', 'Rehab'],
  },
]

export default function TrainingPackList() {
  const navigate = useNavigate()

  return (
    <div className="member-page pt-training-packs min-h-screen bg-slate-950 text-slate-100 py-10 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto space-y-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Gói Huấn Luyện Chuyên Biệt (Training Packs)
          </h1>
          <p className="text-sm sm:text-sm text-slate-400 mt-1">
            Chương trình tập luyện 1-1 chuyên sâu theo mục tiêu thể lực riêng biệt
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {trainingPacks.map((pack) => (
            <div
              key={pack.id}
              className={`bg-slate-900 border rounded-2xl p-6 flex flex-col justify-between shadow-xl ${
                pack.featured
                  ? 'border-emerald-500/80 ring-1 ring-emerald-500/30'
                  : 'border-slate-800'
              }`}
            >
              <div>
                <div className="flex justify-between items-start mb-3">
                  <span className="text-sm font-mono text-emerald-400 font-semibold">
                    {pack.id}
                  </span>
                  <span className="text-sm bg-slate-800 text-slate-300 px-2 py-0.5 rounded">
                    {pack.durationWeeks} tuần ({pack.sessions} buổi)
                  </span>
                </div>

                <h3 className="font-bold text-base text-white mb-2">{pack.title}</h3>
                <p className="text-sm text-slate-400 mb-4 leading-relaxed">{pack.target}</p>

                <div className="flex flex-wrap gap-1.5 mb-6">
                  {pack.tags.map((t) => (
                    <span
                      key={t}
                      className="text-sm bg-slate-800 text-slate-300 px-2 py-0.5 rounded"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-800">
                <div className="text-xl font-black text-white mb-3">
                  {pack.price.toLocaleString('vi-VN')}{' '}
                  <span className="text-sm font-normal text-slate-400">VNĐ</span>
                </div>
                <button
                  onClick={() => navigate('/booking')}
                  className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm shadow-md shadow-emerald-500/20 transition"
                >
                  Đăng ký tập gói này
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
