import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import '../../styles/fithub-improvements.css'
import { api } from '../../services/http'
import PtImage from '../../components/PtImage'
import { addDays, toDateStr, fmtDate } from '../../utils/datetime'

const mapPt = (pt) => ({ ...pt, name: pt.fullName, experience: pt.experienceYears })

export default function PTDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [pt, setPt] = useState(null)
  const [availability, setAvailability] = useState([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const controller = new AbortController()
    const from = toDateStr(new Date())
    const to = toDateStr(addDays(new Date(), 6))
    Promise.all([
      api.pts({ page: 0, size: 20 }, controller.signal),
      api.ptSchedules(id, from, to, controller.signal),
    ])
      .then(([result, slots]) => {
        const trainers = Array.isArray(result) ? result : result.items || []
        const selected = trainers.find((item) => item.id === Number(id))
        setPt(selected ? mapPt(selected) : null)
        const grouped = new Map()
        ;(slots || [])
          .filter((slot) => slot.status === 'AVAILABLE')
          .forEach((slot) => {
            if (!grouped.has(slot.date)) grouped.set(slot.date, [])
            if (grouped.get(slot.date).length < 3) grouped.get(slot.date).push(slot.start)
          })
        setAvailability([...grouped].map(([date, times]) => ({ date, times })).slice(0, 4))
      })
      .catch((e) => {
        if (e.name !== 'AbortError') setError(e.message)
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [id])

  const selectTrainer = () => navigate('/booking', { state: { selectedPtId: pt.id } })
  if (loading)
    return (
      <main className="pt-detail">
        <div className="pt-profile-shell">Đang tải hồ sơ huấn luyện viên…</div>
      </main>
    )
  if (error || !pt)
    return (
      <main className="pt-detail">
        <div className="pt-profile-shell">
          <Link className="pt-back-link" to="/pts">
            ← Quay lại danh sách HLV
          </Link>
          <section className="pt-profile-empty">
            <span>?</span>
            <h1>{error ? 'Không tải được hồ sơ' : 'Không tìm thấy hồ sơ'}</h1>
            <p>{error || 'Huấn luyện viên này không có trong danh sách hiện tại.'}</p>
            <Link to="/pts" className="fb-button fb-button--primary">
              Xem danh sách HLV
            </Link>
          </section>
        </div>
      </main>
    )

  return (
    <main className="pt-detail">
      <div className="pt-profile-shell">
        <Link to="/pts" className="pt-back-link">
          <span aria-hidden="true">←</span> Tất cả huấn luyện viên
        </Link>
        <section className="pt-profile-hero">
          <div className="pt-profile-photo">
            <PtImage src={pt.avatar} alt={pt.name} />
            <span>PERSONAL TRAINER</span>
          </div>
          <div className="pt-profile-intro">
            <div className="pt-profile-rating">
              ★ {pt.rating} <span>({pt.reviewsCount} đánh giá)</span>
            </div>
            <h1>{pt.name}</h1>
            <p>{pt.bio}</p>
            <div className="pt-profile-tags">
              {pt.specialties.map((tag) => (
                <span key={tag}>{tag}</span>
              ))}
            </div>
            <div className="pt-profile-facts">
              <div>
                <strong>{pt.experience} năm</strong>
                <span>Kinh nghiệm</span>
              </div>
              <div>
                <strong>{pt.reviewsCount}+</strong>
                <span>Học viên đánh giá</span>
              </div>
              <div>
                <strong>{Number(pt.price).toLocaleString('vi-VN')} ₫</strong>
                <span>Chi phí mỗi buổi</span>
              </div>
            </div>
            <button className="fb-button fb-button--primary pt-profile-cta" onClick={selectTrainer}>
              Đặt lịch với HLV này <span aria-hidden="true">→</span>
            </button>
          </div>
        </section>
        <section className="pt-profile-content">
          <article className="pt-profile-about">
            <p className="fb-eyebrow">PHONG CÁCH HUẤN LUYỆN</p>
            <h2>Đồng hành cùng mục tiêu của bạn</h2>
            <p>{pt.bio}</p>
            <h3>Chuyên môn</h3>
            <div className="pt-profile-tags">
              {pt.specialties.map((tag) => (
                <span key={tag}>✦ {tag}</span>
              ))}
            </div>
            <div className="pt-profile-note">
              <span>✦</span>
              <p>
                Chọn một khung giờ phù hợp để bắt đầu buổi tập đầu tiên với {pt.name.split(' ')[0]}.
              </p>
            </div>
          </article>
          <aside className="pt-availability-card">
            <div className="pt-panel-heading">
              <div>
                <p className="fb-eyebrow">LỊCH CÓ THỂ ĐẶT</p>
                <h2>Khung giờ gần đây</h2>
              </div>
              <span className="pt-availability-status">
                <i /> Còn chỗ
              </span>
            </div>
            {availability.length ? (
              <div className="pt-availability-list">
                {availability.map((day) => (
                  <div className="pt-availability-day" key={day.date}>
                    <div>
                      <strong>{fmtDate(day.date)}</strong>
                      <span>{day.times.length} khung giờ khả dụng</span>
                    </div>
                    <div className="pt-availability-times">
                      {day.times.map((time) => (
                        <span key={time}>{time}</span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="pt-availability-empty">
                <span>◷</span>
                <p>Chưa có khung giờ trống trong 7 ngày tới.</p>
              </div>
            )}
            <button
              className="fb-button fb-button--primary pt-availability-cta"
              onClick={selectTrainer}
            >
              Xem lịch &amp; đặt buổi tập
            </button>
            <p className="pt-availability-footnote">
              Lịch được lấy từ trạng thái khung giờ hiện tại.
            </p>
          </aside>
        </section>
        <section className="pt-profile-bottom">
          <span className="pt-profile-bottom-icon">✦</span>
          <div>
            <strong>Sẵn sàng bắt đầu hành trình?</strong>
            <p>Đặt một buổi tập và cùng HLV xây dựng lộ trình phù hợp với bạn.</p>
          </div>
          <button className="fb-button fb-button--secondary" onClick={selectTrainer}>
            Chọn lịch tập <span aria-hidden="true">→</span>
          </button>
        </section>
      </div>
    </main>
  )
}
