import { useParams, useNavigate, Link } from 'react-router-dom'
import { mockPTs } from '../../data/mockPTs'

export default function PTDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const pt = mockPTs.find((item) => item.id === Number(id)) || mockPTs[0]

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 py-10 px-4 sm:px-6">
      <div className="max-w-4xl mx-auto space-y-6">
        
        <Link
          to="/pts"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400 hover:text-emerald-300"
        >
          ← Quay lại danh sách HLV
        </Link>

        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl">
          <div className="flex flex-col md:flex-row gap-8 items-start">
            
            {/* Cột trái: Avatar & Quick Action */}
            <div className="text-center md:w-56 w-full flex-shrink-0">
              <img
                src={pt.avatar}
                alt={pt.name}
                className="w-32 h-32 sm:w-40 sm:h-40 rounded-3xl object-cover mx-auto border-4 border-slate-800 shadow-xl"
              />
              <h2 className="text-xl font-bold text-white mt-4">{pt.name}</h2>
              <div className="text-xs text-amber-400 font-bold mt-1">
                ★ {pt.rating} ({pt.reviewsCount} đánh giá tích cực)
              </div>
              <p className="text-xs text-slate-400 mt-1">HLV Thể hình chuyên nghiệp</p>

              <button
                onClick={() => navigate('/booking', { state: { selectedPtId: pt.id } })}
                className="w-full mt-6 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs shadow-lg shadow-emerald-500/20 transition"
              >
                Đặt lịch tập với HLV này →
              </button>
            </div>

            {/* Cột phải: Bio, Chứng chỉ (FR-13) */}
            <div className="flex-1 space-y-6">
              <div>
                <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-2">
                  Tiểu sử & Triết lý huấn luyện
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed bg-slate-950 p-4 rounded-xl border border-slate-800">
                  {pt.bio}
                </p>
              </div>

              {/* Bằng cấp & Chứng chỉ minh chứng (FR-13) */}
              <div>
                <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-3">
                  Bằng cấp & Chứng nhận quốc tế (FR-13)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="p-3 rounded-xl bg-emerald-950/30 border border-emerald-900/60 flex items-center gap-2.5">
                    <span className="text-emerald-400 font-bold">✓</span>
                    <span className="text-xs text-emerald-200">NASM Certified Personal Trainer (CPT)</span>
                  </div>
                  <div className="p-3 rounded-xl bg-emerald-950/30 border border-emerald-900/60 flex items-center gap-2.5">
                    <span className="text-emerald-400 font-bold">✓</span>
                    <span className="text-xs text-emerald-200">Chứng chỉ Sơ cấp cứu CPR/AED Quốc tế</span>
                  </div>
                  <div className="p-3 rounded-xl bg-emerald-950/30 border border-emerald-900/60 flex items-center gap-2.5">
                    <span className="text-emerald-400 font-bold">✓</span>
                    <span className="text-xs text-emerald-200">Chứng nhận Dinh dưỡng Thể hình ACSM</span>
                  </div>
                  <div className="p-3 rounded-xl bg-emerald-950/30 border border-emerald-900/60 flex items-center gap-2.5">
                    <span className="text-emerald-400 font-bold">✓</span>
                    <span className="text-xs text-emerald-200">Bằng Cử nhân Thể dục Thể thao (ĐH TDTT)</span>
                  </div>
                </div>
              </div>

              {/* Video / Hình ảnh tập luyện mẫu */}
              <div>
                <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-2">
                  Video hướng dẫn kỹ thuật mẫu
                </h3>
                <div className="h-36 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-center text-slate-500 text-xs">
                  🎬 Video: Hướng dẫn kỹ thuật Squat & Deadlift an toàn khớp gối (Demo Video)
                </div>
              </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  )
}
