import { useEffect, useLayoutEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import './GymShowcase.css'

/* 4 cảnh minh hoạ vector tự vẽ (không cần tải ảnh). Muốn dùng ảnh thật: <GymShowcase images={[{src:'/gym1.jpg',title:'...',text:'...'}]} /> */
const bar = (x, y, w, h, r = 6, fill = '#e7e5e4') => (
  <rect x={x} y={y} width={w} height={h} rx={r} fill={fill} />
)

const ARTS = {
  strength: (
    <svg viewBox="0 0 1200 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="gs1" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2b2724" />
          <stop offset="1" stopColor="#4a3a30" />
        </linearGradient>
        <radialGradient id="gs1g" cx=".78" cy=".5" r=".5">
          <stop offset="0" stopColor="#ff6a1a" stopOpacity=".55" />
          <stop offset="1" stopColor="#ff6a1a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="1200" height="300" fill="url(#gs1)" />
      <rect width="1200" height="300" fill="url(#gs1g)" />
      <rect y="236" width="1200" height="64" fill="#1b1917" />
      {bar(560, 140, 560, 14, 7, '#cfcac3')}
      {bar(520, 96, 26, 102, 6, '#18181b')}
      {bar(548, 108, 22, 78, 6, '#3f3f46')}
      {bar(486, 112, 30, 70, 6, '#ff6a1a')}
      {bar(1100, 96, 26, 102, 6, '#18181b')}
      {bar(1076, 108, 22, 78, 6, '#3f3f46')}
      {bar(1130, 112, 30, 70, 6, '#ff6a1a')}
      <ellipse cx="840" cy="246" rx="300" ry="9" fill="#000" opacity=".35" />
    </svg>
  ),
  cardio: (
    <svg viewBox="0 0 1200 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="gs2" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#1f2937" />
          <stop offset="1" stopColor="#3b2f2a" />
        </linearGradient>
      </defs>
      <rect width="1200" height="300" fill="url(#gs2)" />
      <circle cx="930" cy="130" r="120" fill="#ff6a1a" opacity=".22" />
      <path
        d="M0 210 H520 L560 210 L590 150 L630 250 L665 120 L700 210 H1200"
        fill="none"
        stroke="#ff8a4c"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity=".9"
      />
      <g stroke="#f5f1ea" strokeWidth="13" strokeLinecap="round" fill="none">
        <circle cx="930" cy="82" r="20" fill="#f5f1ea" stroke="none" />
        <path d="M925 108 L905 170 L870 200 M905 170 L945 190 L985 236 M925 120 L970 140 L1000 120 M925 120 L880 130 L850 160" />
      </g>
      <rect y="262" width="1200" height="38" fill="#14110f" />
    </svg>
  ),
  yoga: (
    <svg viewBox="0 0 1200 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="gs3" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f2c9a0" />
          <stop offset=".6" stopColor="#c98b6a" />
          <stop offset="1" stopColor="#5b3d33" />
        </linearGradient>
      </defs>
      <rect width="1200" height="300" fill="url(#gs3)" />
      <circle cx="880" cy="130" r="86" fill="#fff4e2" opacity=".85" />
      <path d="M0 250 Q300 200 600 245 T1200 230 V300 H0Z" fill="#3d2a24" opacity=".55" />
      <g fill="#2a1f1b">
        <circle cx="880" cy="118" r="17" />
        <path d="M862 142 Q880 134 898 142 L908 196 Q880 204 852 196Z" />
        <path d="M852 196 Q820 212 790 232 Q830 246 880 240 Q930 246 970 232 Q940 212 908 196Z" />
        <path d="M862 146 L826 176 L836 184 L868 160Z M898 146 L934 176 L924 184 L892 160Z" />
      </g>
    </svg>
  ),
  coach: (
    <svg viewBox="0 0 1200 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="gs4" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#242220" />
          <stop offset="1" stopColor="#3a332d" />
        </linearGradient>
      </defs>
      <rect width="1200" height="300" fill="url(#gs4)" />
      <rect y="250" width="1200" height="50" fill="#171513" />
      <g>
        <path d="M700 250 V190 Q700 150 742 150 Q784 150 784 190 V250Z" fill="#18181b" />
        <rect x="726" y="128" width="32" height="26" rx="10" fill="#18181b" />
        <rect x="738" y="112" width="8" height="22" rx="4" fill="#52525b" />
        <rect x="816" y="196" width="150" height="14" rx="7" fill="#cfcac3" />
        <rect x="796" y="176" width="20" height="54" rx="5" fill="#ff6a1a" />
        <rect x="966" y="176" width="20" height="54" rx="5" fill="#ff6a1a" />
        <rect x="1010" y="204" width="90" height="46" rx="8" fill="#27272a" />
        <rect x="1020" y="214" width="70" height="8" rx="4" fill="#ff6a1a" />
      </g>
      <circle cx="560" cy="150" r="62" fill="none" stroke="#f5f1ea" strokeWidth="8" opacity=".9" />
      <rect x="546" y="72" width="28" height="14" rx="4" fill="#f5f1ea" />
      <path
        d="M560 150 L560 108 M560 150 L592 168"
        stroke="#ff6a1a"
        strokeWidth="7"
        strokeLinecap="round"
      />
    </svg>
  ),
}

const DEFAULTS = [
  {
    key: 'strength',
    tag: 'SỨC MẠNH',
    title: 'Tập luyện đúng cách, tiến bộ mỗi ngày',
    text: 'Giáo án cá nhân hoá cùng huấn luyện viên chuyên nghiệp.',
  },
  {
    key: 'cardio',
    tag: 'CARDIO',
    title: 'Bền bỉ hơn sau từng buổi tập',
    text: 'Theo dõi nhịp tim và tiến độ luyện tập của bạn.',
  },
  {
    key: 'yoga',
    tag: 'YOGA & PHỤC HỒI',
    title: 'Cân bằng cơ thể và tinh thần',
    text: 'Lớp yoga, pilates và giãn cơ cho mọi cấp độ.',
  },
  {
    key: 'coach',
    tag: 'HLV CÁ NHÂN',
    title: 'Đặt lịch PT chỉ trong 3 bước',
    text: 'Chọn huấn luyện viên, chọn giờ, xác nhận.',
  },
]

export default function GymShowcase({ images, interval = 5000 }) {
  const slides = images?.length
    ? images.map((im, i) => ({
        key: `img${i}`,
        tag: im.tag,
        title: im.title,
        text: im.text,
        src: im.src,
      }))
    : DEFAULTS
  const [i, setI] = useState(0)
  const [paused, setPaused] = useState(false)
  const [host, setHost] = useState(null)

  // Chèn banner vào ĐẦU khung nội dung của trang (không nằm cạnh thanh menu nên không bị che/đẩy xuống)
  useLayoutEffect(() => {
    const target =
      document.querySelector('.fb-shell') ||
      document.querySelector('.page-container') ||
      document.querySelector('main')
    if (!target) return undefined
    const el = document.createElement('div')
    el.className = 'gym-showcase-host'
    target.prepend(el)
    setHost(el)
    return () => {
      el.remove()
      setHost(null)
    }
  }, [])

  useEffect(() => {
    if (paused || slides.length < 2) return undefined
    const t = setInterval(() => setI((v) => (v + 1) % slides.length), interval)
    return () => clearInterval(t)
  }, [paused, slides.length, interval])

  if (!host) return null
  return createPortal(
    <div className="gym-showcase-wrap">
      <section
        className="gym-showcase"
        aria-roledescription="carousel"
        aria-label="Hình ảnh phòng tập"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
      >
        {slides.map((s, idx) => (
          <div
            key={s.key}
            className={`gym-slide ${idx === i ? 'is-active' : ''}`}
            aria-hidden={idx !== i}
          >
            {s.src ? <img src={s.src} alt={s.title || ''} /> : ARTS[s.key]}
            <div className="gym-caption">
              {s.tag && <small>{s.tag}</small>}
              <strong>{s.title}</strong>
              {s.text && <span>{s.text}</span>}
            </div>
          </div>
        ))}
        <div className="gym-dots">
          {slides.map((s, idx) => (
            <button
              key={s.key}
              type="button"
              className={idx === i ? 'is-active' : ''}
              aria-label={`Ảnh ${idx + 1}`}
              onClick={() => setI(idx)}
            />
          ))}
        </div>
      </section>
    </div>,
    host,
  )
}
