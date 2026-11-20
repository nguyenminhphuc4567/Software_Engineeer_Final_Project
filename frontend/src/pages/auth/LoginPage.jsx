import { useState } from 'react'
import { useLocation, Link, Navigate } from 'react-router-dom'
import { useAuth, homeFor } from '../../context/AuthContext'

// Tài khoản mẫu trong seed backend (db/dev/V1000) phục vụ kiểm thử nhanh
const DEMO_ACCOUNTS = {
  MEMBER: { label: 'Hội viên', identifier: 'member1@fithub.vn', password: 'Password1' },
  PT: { label: 'HLV (PT)', identifier: 'pt.nguyen@fithub.vn', password: 'Password1' },
  STAFF: { label: 'Nhân viên', identifier: 'staff@fithub.vn', password: 'Password1' },
  ADMIN: { label: 'Admin', identifier: 'admin@fithub.vn', password: 'Password1' },
}

export default function LoginPage() {
  const location = useLocation()
  const { user, login } = useAuth()

  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [rememberDevice, setRememberDevice] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(
    location.state?.registered ? 'Đăng ký tài khoản thành công! Bạn có thể đăng nhập ngay bây giờ.' : ''
  )
  const [loading, setLoading] = useState(false)
  const [showForgotModal, setShowForgotModal] = useState(false)

  // Đã có phiên đăng nhập thì chuyển hướng thẳng theo role
  if (user) {
    return <Navigate to={homeFor(user.role)} replace />
  }

  const fillDemo = (key) => {
    setIdentifier(DEMO_ACCOUNTS[key].identifier)
    setPassword(DEMO_ACCOUNTS[key].password)
    setError('')
  }

  const handleSubmit = async (e) => {
    if (e) e.preventDefault()
    if (loading) return
    if (!identifier.trim() || !password) {
      setError('Vui lòng nhập Email hoặc Số điện thoại và Mật khẩu')
      return
    }
    setError('')
    setSuccess('')
    setLoading(true)
    try {
      await login(identifier.trim(), password)
    } catch (err) {
      setError(err.message || 'Đăng nhập không thành công. Vui lòng kiểm tra lại thông tin.')
      setLoading(false)
    }
  }

  return (
    <div
      id="fithub-login-page"
      className="min-h-screen w-full bg-[#f9f9fb] text-[#1a1c1d] antialiased flex flex-col justify-between selection:bg-black selection:text-white relative"
    >
      {/* CSS cô lập - miễn nhiễm với việc theme.css đảo màu .bg-white hoặc ghi đè input */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Hanken+Grotesk:ital,wght@0,300..900;1,300..900&family=JetBrains+Mono:ital,wght@0,100..800;1,100..800&family=Space+Grotesk:wght@300..700&display=swap');
        
        #fithub-login-page {
          background-color: #f9f9fb !important;
          color: #1a1c1d !important;
        }

        .font-hero {
          font-family: 'Space Grotesk', sans-serif;
          font-size: clamp(32px, 4.2vw, 54px);
          line-height: 1.08;
          font-weight: 700;
          letter-spacing: -0.04em;
        }
        .font-headline {
          font-family: 'Space Grotesk', sans-serif;
        }
        .font-mono-code {
          font-family: 'JetBrains Mono', monospace;
        }
        .font-body {
          font-family: 'Hanken Grotesk', sans-serif;
        }

        /* Thẻ thông tin dập nổi bên trái */
        #fithub-login-page .clay-white-card {
          background-color: #ffffff !important;
          color: #1a1c1d !important;
        }

        /* Nút ĐĂNG NHẬP VÀO FITHUB: Nền trắng tuyệt đối, chữ và icon đen rõ nét */
        #fithub-login-page .clay-cta-primary {
          background-color: #ffffff !important;
          color: #000000 !important;
        }
        #fithub-login-page .clay-cta-primary span,
        #fithub-login-page .clay-cta-primary svg {
          color: #000000 !important;
          stroke: #000000 !important;
        }

        /* Khối đăng nhập màu than bên phải */
        #fithub-login-page .clay-dark-pod {
          background-color: #18191d !important;
          color: #ffffff !important;
        }

        /* Ô nhập liệu: nền trắng tuyệt đối, chữ đen đậm dễ đọc, triệt tiêu viền trắng từ theme.css */
        #fithub-login-page .clay-white-input-box {
          background-color: #ffffff !important;
          background: #ffffff !important;
          border: 1px solid rgba(255, 255, 255, 0.4) !important;
        }
        #fithub-login-page input.clay-inner-input {
          background-color: transparent !important;
          background: transparent !important;
          color: #111827 !important;
          border: none !important;
          outline: none !important;
          box-shadow: none !important;
        }
        #fithub-login-page input.clay-inner-input::placeholder {
          color: #9ca3af !important;
        }
        #fithub-login-page input.clay-inner-input:focus {
          border: none !important;
          outline: none !important;
          box-shadow: none !important;
        }

        /* Khối giờ mở cửa & hotline: tương phản cao, nổi bật trên nền than */
        #fithub-login-page .info-footer-box {
          background-color: #23252d !important;
          border: 1px solid rgba(255, 255, 255, 0.16) !important;
        }
      `}</style>

            {/* Modal hỗ trợ Quên mật khẩu thực tế */}
      {showForgotModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
          <div
            className="w-full max-w-md rounded-3xl p-6 sm:p-8 shadow-2xl border border-white/10"
            style={{
              backgroundColor: '#18191d',
              color: '#ffffff',
              boxShadow: '0 20px 40px -8px rgba(0,0,0,0.7), inset 1px 1px 2px rgba(255,255,255,0.15)'
            }}
          >
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center text-white border border-white/10">
                <svg className="w-5 h-5 fill-none stroke-current stroke-2" viewBox="0 0 24 24">
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                  <path d="M7 11V7a5 5 0 0110 0v4" />
                </svg>
              </div>
              <div>
                {/* 1. Tiêu đề trắng sáng rõ nét */}
                <h3 className="font-headline font-bold text-lg tracking-tight" style={{ color: '#ffffff' }}>
                  Quên mật khẩu truy cập?
                </h3>
                <p className="text-xs font-mono-code" style={{ color: '#a1a1aa' }}>
                  Hỗ trợ khôi phục tài khoản FitHub
                </p>
              </div>
            </div>

            {/* 2. Đoạn mô tả màu xám sáng dễ đọc */}
            <p className="text-sm mb-5 leading-relaxed font-body" style={{ color: '#d4d4d8' }}>
              Để bảo vệ thông tin hội viên, mật khẩu được quản lý trực tiếp bởi hệ thống quản trị. Vui lòng liên hệ quầy Lễ tân hoặc đường dây nóng để được cấp lại mật khẩu ngay:
            </p>

            <div
              className="p-4 rounded-2xl space-y-2 mb-6 text-sm font-mono-code"
              style={{
                backgroundColor: '#ffffff',
                color: '#111827',
                border: '1px solid #e5e7eb',
                boxShadow: '0 2px 8px rgba(0,0,0,0.15)'
              }}
            >
              <div className="flex items-center justify-between">
                <span style={{ color: '#4b5563' }}>📞 Hotline hỗ trợ:</span>
                <span className="font-bold" style={{ color: '#000000' }}>1900 6868</span>
              </div>
              <div className="flex items-center justify-between">
                <span style={{ color: '#4b5563' }}>✉️ Email hỗ trợ:</span>
                <span className="font-bold" style={{ color: '#000000' }}>hotro@fithub.vn</span>
              </div>
              <div className="flex items-center justify-between">
                <span style={{ color: '#4b5563' }}>🏢 Quầy lễ tân:</span>
                <span className="font-bold" style={{ color: '#000000' }}>06:00 - 22:00</span>
              </div>
            </div>

            {/* 3. Nút bấm nền trắng chữ đen nổi bật hoàn toàn */}
            <button
              type="button"
              onClick={() => setShowForgotModal(false)}
              className="w-full py-3.5 rounded-full font-headline text-sm font-bold tracking-tight active:scale-[0.98] transition-all cursor-pointer shadow-lg"
              style={{
                backgroundColor: '#ffffff',
                color: '#000000',
                boxShadow: '0 4px 14px rgba(0,0,0,0.3), inset 0 1px 2px rgba(255,255,255,1)'
              }}
            >
              ĐÃ HIỂU, QUAY LẠI ĐĂNG NHẬP
            </button>
          </div>
        </div>
      )}


      <div className="w-full max-w-7xl mx-auto px-6 py-8 lg:py-12 flex-1 flex flex-col justify-between">
        {/* ================= THANH ĐIỀU HƯỚNG / TIÊU ĐỀ TRÊN CÙNG ================= */}
        <header className="flex flex-wrap items-center justify-between gap-4 mb-10 lg:mb-14">
          {/* Logo & Thương hiệu */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#eeeef0] flex items-center justify-center text-black shadow-[6px_8px_16px_-2px_rgba(15,15,17,0.08),inset_2px_2px_4px_rgba(255,255,255,0.9),inset_-2px_-2px_4px_rgba(15,15,17,0.06)]">
              {/* Tạ đôi */}
              <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                <path d="M6 5v2H5c-.55 0-1 .45-1 1v2c0 .55.45 1 1 1h1v2c-.55 0-1 .45-1 1v2c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-2h8v2c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-2c0-.55-.45-1-1-1h1c.55 0 1-.45 1-1V8c0-.55-.45-1-1-1h-1V5c0-.55-.45-1-1-1h-1c-.55 0-1 .45-1 1v2H8V5c0-.55-.45-1-1-1H6c-.55 0-1 .45-1 1zm2 4h8v6H8V9z" />
              </svg>
            </div>
            <div className="flex flex-col">
              <span className="font-headline text-[20px] font-bold tracking-tight text-black">
                FITHUB<span className="text-[#5f5e60]">.OS</span>
              </span>
              <span className="font-mono-code text-[10px] text-[#5d5e63] uppercase tracking-widest font-medium">
                Hệ thống Quản lý Phòng tập FitHub
              </span>
            </div>
          </div>

          {/* Trạng thái phòng tập bên phải */}
          <div className="flex flex-wrap items-center gap-3 sm:gap-4">
            <div className="flex items-center gap-2.5 px-4 py-2 rounded-full bg-[#eeeef0] shadow-[inset_2px_2px_4px_rgba(15,15,17,0.08),inset_-2px_-2px_4px_rgba(255,255,255,0.9)]">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-600"></span>
              </span>
              <span className="font-mono-code text-[12px] font-semibold text-black tracking-wide">
                ĐANG MỞ CỬA // 06:00 - 22:00
              </span>
              <span className="text-[#c8c5ca] font-mono-code text-[12px]">/</span>
              <span className="font-mono-code text-[12px] text-[#5d5e63]">HỖ TRỢ TẬP LUYỆN</span>
            </div>

            <div className="h-10 px-4 rounded-full bg-[#eeeef0] text-[#1a1c1d] font-mono-code text-[12px] font-medium flex items-center gap-2 shadow-[6px_8px_14px_-2px_rgba(15,15,17,0.07),inset_2px_2px_4px_rgba(255,255,255,0.9),inset_-2px_-2px_4px_rgba(15,15,17,0.05)]">
              <svg className="w-4 h-4 fill-current text-[#47464a]" viewBox="0 0 24 24">
                <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 010-5 2.5 2.5 0 010 5z" />
              </svg>
              <span>TRUNG TÂM THỂ THAO FITHUB</span>
            </div>
          </div>
        </header>

        {/* ================= KHÔNG GIAN LÀM VIỆC 2 CỘT ================= */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Cột trái: Giới thiệu & Thẻ thông tin dịch vụ thực tế */}
          <div className="lg:col-span-6 flex flex-col justify-between space-y-8 lg:space-y-10 lg:pr-4">
            {/* Tiêu đề & Giới thiệu */}
            <div className="flex flex-col space-y-5">
              <div className="inline-flex items-center gap-2 self-start px-3.5 py-1.5 rounded-full bg-[#eeeef0] text-black font-mono-code text-[11px] font-semibold shadow-[4px_6px_12px_-2px_rgba(15,15,17,0.06),inset_2px_2px_3px_rgba(255,255,255,0.8)]">
                <svg className="w-3.5 h-3.5 fill-none stroke-current stroke-2" viewBox="0 0 24 24">
                  <path d="M16 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
                  <circle cx="8.5" cy="7" r="4" />
                  <polyline points="17 11 19 13 23 9" />
                </svg>
                <span>CỔNG THÀNH VIÊN VÀ HUẤN LUYỆN VIÊN</span>
              </div>

              <h1 className="font-hero text-black tracking-tighter">
                RÈN LUYỆN MỖI NGÀY.<br />BỨT PHÁ BẢN THÂN.
              </h1>

              <p className="font-body text-[16px] sm:text-[18px] text-[#5d5e63] max-w-lg leading-relaxed">
                Nền tảng quản lý tập luyện cá nhân, đặt lịch huấn luyện viên chuyên nghiệp, theo dõi gói tập và kết nối dịch vụ phòng gym nhanh chóng.
              </p>
            </div>

            {/* Ma trận 3 thẻ thông tin thực tế: HLV, Lớp tập, Thiết bị */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
              {/* Thẻ 1: Huấn luyện viên cá nhân */}
              <div
                className="clay-white-card p-5 rounded-2xl flex flex-col justify-between h-44 shadow-[12px_16px_28px_-4px_rgba(15,15,17,0.08),4px_6px_12px_-2px_rgba(15,15,17,0.04),inset_3px_3px_6px_0px_rgba(255,255,255,0.9),inset_-4px_-4px_8px_0px_rgba(15,15,17,0.04)] hover:-translate-y-0.5 transition-transform"
                style={{ backgroundColor: '#ffffff', color: '#1a1c1d' }}
              >
                <div className="w-10 h-10 rounded-full bg-[#eeeef0] flex items-center justify-center text-black shadow-[inset_2px_2px_4px_rgba(15,15,17,0.08),inset_-2px_-2px_4px_rgba(255,255,255,0.9)]">
                  {/* Icon HLV */}
                  <svg className="w-5 h-5 fill-none stroke-current stroke-2" viewBox="0 0 24 24">
                    <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
                    <circle cx="9" cy="7" r="4" />
                    <path d="M23 21v-2a4 4 0 00-3-3.87" />
                    <path d="M16 3.13a4 4 0 010 7.75" />
                  </svg>
                </div>
                <div>
                  <div className="font-headline text-[22px] font-bold text-black tracking-tight">HLV 1 kèm 1</div>
                  <div className="font-mono-code text-[11px] text-[#5d5e63] mt-1 leading-snug">
                    Đặt lịch &amp; lộ trình tập riêng
                  </div>
                </div>
              </div>

              {/* Thẻ 2: Lớp học đa dạng */}
              <div
                className="clay-white-card p-5 rounded-2xl flex flex-col justify-between h-44 shadow-[12px_16px_28px_-4px_rgba(15,15,17,0.08),4px_6px_12px_-2px_rgba(15,15,17,0.04),inset_3px_3px_6px_0px_rgba(255,255,255,0.9),inset_-4px_-4px_8px_0px_rgba(15,15,17,0.04)] hover:-translate-y-0.5 transition-transform"
                style={{ backgroundColor: '#ffffff', color: '#1a1c1d' }}
              >
                <div className="w-10 h-10 rounded-full bg-[#eeeef0] flex items-center justify-center text-black shadow-[inset_2px_2px_4px_rgba(15,15,17,0.08),inset_-2px_-2px_4px_rgba(255,255,255,0.9)]">
                  {/* Icon Lịch tập */}
                  <svg className="w-5 h-5 fill-none stroke-current stroke-2" viewBox="0 0 24 24">
                    <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                    <line x1="16" y1="2" x2="16" y2="6" />
                    <line x1="8" y1="2" x2="8" y2="6" />
                    <line x1="3" y1="10" x2="21" y2="10" />
                  </svg>
                </div>
                <div>
                  <div className="font-headline text-[22px] font-bold text-black tracking-tight">50+ Lớp/Tuần</div>
                  <div className="font-mono-code text-[11px] text-[#5d5e63] mt-1 leading-snug">
                    Yoga, Boxing, HIIT &amp; Zumba
                  </div>
                </div>
              </div>

              {/* Thẻ 3: Thiết bị tập luyện chuẩn */}
              <div
                className="clay-white-card p-5 rounded-2xl flex flex-col justify-between h-44 shadow-[12px_16px_28px_-4px_rgba(15,15,17,0.08),4px_6px_12px_-2px_rgba(15,15,17,0.04),inset_3px_3px_6px_0px_rgba(255,255,255,0.9),inset_-4px_-4px_8px_0px_rgba(15,15,17,0.04)] hover:-translate-y-0.5 transition-transform"
                style={{ backgroundColor: '#ffffff', color: '#1a1c1d' }}
              >
                <div className="w-10 h-10 rounded-full bg-[#eeeef0] flex items-center justify-center text-black shadow-[inset_2px_2px_4px_rgba(15,15,17,0.08),inset_-2px_-2px_4px_rgba(255,255,255,0.9)]">
                  {/* Icon Thiết bị / Huy chương */}
                  <svg className="w-5 h-5 fill-none stroke-current stroke-2" viewBox="0 0 24 24">
                    <path d="M12 8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z" />
                    <path d="M20.59 13.41l-7.17 7.17a2 2 0 01-2.83 0L3.41 13.41a2 2 0 010-2.83l7.17-7.17a2 2 0 012.83 0l7.17 7.17a2 2 0 010 2.83z" />
                  </svg>
                </div>
                <div>
                  <div className="font-headline text-[22px] font-bold text-black tracking-tight">Chuẩn Quốc Tế</div>
                  <div className="font-mono-code text-[11px] text-[#5d5e63] mt-1 leading-snug">
                    Máy tập Cardio &amp; Tạ tự do mới
                  </div>
                </div>
              </div>
            </div>

            {/* Tiện ích thực tế: Trạng thái không gian tập luyện */}
            <div className="p-5 sm:p-6 rounded-2xl bg-[#eeeef0] flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-[inset_3px_3px_6px_rgba(15,15,17,0.06),inset_-3px_-3px_6px_rgba(255,255,255,0.9)]">
              <div className="flex flex-col">
                <span className="font-mono-code text-[11px] text-[#5d5e63] uppercase tracking-wider font-medium">
                  Mật độ phòng tập thời điểm này
                </span>
                <span className="font-headline text-[20px] sm:text-[22px] font-bold text-black tracking-tight mt-0.5">
                  Thoáng đãng • Chuyên nghiệp
                </span>
                <span className="font-mono-code text-[11px] text-[#77767b] mt-1">
                  Khung giờ vắng: 06:00 - 16:00 | Giờ cao điểm: 17:30 - 20:00
                </span>
              </div>

              <div className="flex items-center gap-2 self-start sm:self-center">
                <div className="px-3.5 py-1.5 rounded-full bg-white text-emerald-700 font-mono-code text-[12px] font-bold shadow-[2px_3px_6px_rgba(15,15,17,0.08)] flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                  LÝ TƯỞNG
                </div>
              </div>
            </div>

            {/* Thông tin hỗ trợ phòng tập */}
            <div className="pt-1 flex flex-wrap items-center gap-x-6 gap-y-2 text-[#5d5e63] font-mono-code text-[12px]">
              <span className="flex items-center gap-1.5">
                <span className="text-black font-semibold">📍 Địa chỉ:</span> Tầng 3, Trung tâm Thể thao FitHub
              </span>
              <span className="flex items-center gap-1.5">
                <span className="text-black font-semibold">📞 Hotline:</span> 1900 6868
              </span>
            </div>
          </div>

          {/* Cột phải: Khối Đăng nhập tinh gọn, tập trung vào công năng */}
          <div className="lg:col-span-6 flex justify-center">
            <div
              className="clay-dark-pod w-full max-w-xl rounded-[2.5rem] p-7 sm:p-10 shadow-[24px_32px_56px_-8px_rgba(0,0,0,0.45),12px_16px_24px_-4px_rgba(0,0,0,0.3),inset_2px_2px_4px_rgba(255,255,255,0.18),inset_-3px_-3px_6px_rgba(0,0,0,0.8)] relative"
              style={{ backgroundColor: '#18191d', color: '#ffffff' }}
            >
              {/* Tiêu đề khối đăng nhập */}
              <div className="flex items-center justify-between pb-6 border-b border-white/5">
                <div className="flex flex-col">
                  <span className="font-headline text-[24px] sm:text-[28px] font-bold tracking-tight text-white" style={{ color: '#ffffff' }}>
                    ĐĂNG NHẬP HỆ THỐNG
                  </span>
                  <span className="font-mono-code text-[11px] text-[#858386] tracking-wider uppercase mt-0.5">
                    Dành cho Hội viên, Huấn luyện viên &amp; Nhân viên
                  </span>
                </div>
                <div className="px-3 py-1.5 rounded-full bg-[#24262b] text-white flex items-center gap-2 shadow-[inset_2px_2px_4px_rgba(0,0,0,0.6),inset_-1px_-1px_2px_rgba(255,255,255,0.1)]">
                  <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                  <span className="font-mono-code text-[11px] tracking-wider font-semibold" style={{ color: '#ffffff' }}>KẾT NỐI AN TOÀN</span>
                </div>
              </div>

              {/* Nút chọn nhanh tài khoản mẫu (phục vụ kiểm thử & chấm đồ án) */}
              <div className="mt-6 p-3 rounded-2xl bg-[#131417]/80 border border-white/5">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-mono-code text-[10px] text-[#858386] uppercase tracking-wider">
                    Chọn loại tài khoản:
                  </span>
                  <span className="font-mono-code text-[9px] text-[#5d5e63]">DỮ LIỆU FIT-HUB</span>
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {Object.entries(DEMO_ACCOUNTS).map(([key, acc]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => fillDemo(key)}
                      className="py-1.5 px-2 rounded-xl bg-[#202226] hover:bg-[#2c2f36] active:scale-95 text-[#c8c5ca] hover:text-white font-mono-code text-[11px] font-medium transition-all text-center truncate shadow-[2px_2px_4px_rgba(0,0,0,0.3)]"
                    >
                      {acc.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Thông báo lỗi / thành công */}
              {error && (
                <div role="alert" className="mt-4 p-3.5 rounded-xl bg-rose-950/40 border border-rose-500/30 text-rose-300 text-xs font-mono-code flex items-start gap-2.5">
                  <span className="text-sm">⚠️</span>
                  <span className="flex-1 leading-relaxed">{error}</span>
                </div>
              )}
              {success && (
                <div role="status" className="mt-4 p-3.5 rounded-xl bg-emerald-950/40 border border-emerald-500/30 text-emerald-300 text-xs font-mono-code flex items-start gap-2.5">
                  <span className="text-sm">✓</span>
                  <span className="flex-1 leading-relaxed">{success}</span>
                </div>
              )}

              {/* Form nhập thông tin đăng nhập */}
              <form className="mt-5 space-y-4" onSubmit={handleSubmit} noValidate>
                {/* Ô 1: Email hoặc số điện thoại */}
                <div className="flex flex-col space-y-1.5">
                  <div className="flex justify-between items-center">
                    <label
                      htmlFor="memberId"
                      className="font-mono-code text-[11px] text-[#858386] uppercase tracking-wider font-medium"
                    >
                      Email hoặc Số điện thoại
                    </label>
                    <span className="font-mono-code text-[10px] text-[#77767b]">
                      Ví dụ: member1@fithub.vn
                    </span>
                  </div>

                  <div
                    className="clay-white-input-box flex items-center w-full h-12 rounded-2xl px-4 transition-all focus-within:ring-2 focus-within:ring-stone-400"
                    style={{
                      backgroundColor: '#ffffff',
                      boxShadow: '0 4px 14px -2px rgba(0,0,0,0.25), inset 0 1px 2px rgba(255,255,255,1)'
                    }}
                  >
                    <input
                      id="memberId"
                      type="text"
                      autoComplete="username"
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      placeholder="Nhập email hoặc số điện thoại..."
                      className="clay-inner-input flex-1 min-w-0 font-body text-[14px] font-medium"
                      style={{
                        backgroundColor: 'transparent',
                        color: '#111827',
                        border: 'none',
                        outline: 'none',
                        boxShadow: 'none'
                      }}
                    />
                    <div className="flex-shrink-0 flex items-center justify-center pl-2 text-[#64748b] pointer-events-none">
                      <svg className="w-5 h-5 fill-none stroke-current stroke-2" viewBox="0 0 24 24">
                        <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" />
                        <circle cx="12" cy="7" r="4" />
                      </svg>
                    </div>
                  </div>
                </div>

                {/* Ô 2: Mật khẩu */}
                <div className="flex flex-col space-y-1.5">
                  <div className="flex justify-between items-center">
                    <label
                      htmlFor="passcode"
                      className="font-mono-code text-[11px] text-[#858386] uppercase tracking-wider font-medium"
                    >
                      Mật khẩu
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowForgotModal(true)}
                      className="font-mono-code text-[10px] text-[#c8c5ca] hover:text-white hover:underline underline-offset-4 transition-colors"
                    >
                      Quên mật khẩu?
                    </button>
                  </div>

                  <div
                    className="clay-white-input-box flex items-center w-full h-12 rounded-2xl px-4 transition-all focus-within:ring-2 focus-within:ring-stone-400"
                    style={{
                      backgroundColor: '#ffffff',
                      boxShadow: '0 4px 14px -2px rgba(0,0,0,0.25), inset 0 1px 2px rgba(255,255,255,1)'
                    }}
                  >
                    <input
                      id="passcode"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••••••"
                      className="clay-inner-input flex-1 min-w-0 font-body text-[14px] font-medium"
                      style={{
                        backgroundColor: 'transparent',
                        color: '#111827',
                        border: 'none',
                        outline: 'none',
                        boxShadow: 'none'
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="flex-shrink-0 flex items-center justify-center pl-2 text-[#64748b] hover:text-[#0f172a] transition-colors cursor-pointer"
                      aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                    >
                      {showPassword ? (
                        <svg className="w-5 h-5 fill-none stroke-current stroke-2" viewBox="0 0 24 24">
                          <path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24" />
                          <line x1="1" y1="1" x2="23" y2="23" />
                        </svg>
                      ) : (
                        <svg className="w-5 h-5 fill-none stroke-current stroke-2" viewBox="0 0 24 24">
                          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                          <circle cx="12" cy="12" r="3" />
                        </svg>
                      )}
                    </button>
                  </div>
                </div>

                {/* Ghi nhớ thiết bị & Bảo mật kết nối */}
                <div className="flex items-center justify-between pt-1">
                  <label
                    onClick={() => setRememberDevice(!rememberDevice)}
                    className="flex items-center gap-2.5 cursor-pointer select-none"
                  >
                    <div className="w-5 h-5 rounded-md bg-[#121316] flex items-center justify-center shadow-[inset_2px_2px_4px_rgba(0,0,0,0.8),inset_-1px_-1px_2px_rgba(255,255,255,0.08)]">
                      {rememberDevice && (
                        <div className="w-2.5 h-2.5 rounded-sm bg-white shadow-[0_0_4px_rgba(255,255,255,0.8)]" />
                      )}
                    </div>
                    <span className="font-mono-code text-[11px] text-[#858386] font-medium">
                      Ghi nhớ phiên đăng nhập
                    </span>
                  </label>
                  <div className="flex items-center gap-1.5 text-[#77767b]">
                    <svg className="w-3.5 h-3.5 fill-none stroke-current stroke-2" viewBox="0 0 24 24">
                      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                      <path d="M7 11V7a5 5 0 0110 0v4" />
                    </svg>
                    <span className="font-mono-code text-[10px] tracking-wider uppercase font-medium">
                      MÃ HÓA BẢO MẬT
                    </span>
                  </div>
                </div>

                {/* Nút bấm ĐĂNG NHẬP VÀO FITHUB duy nhất, nổi bật và hoạt động thật */}
                <button
                  type="submit"
                  disabled={loading}
                  className="clay-cta-primary w-full mt-4 py-4 px-6 rounded-full font-headline text-[17px] sm:text-[18px] font-bold tracking-tight flex items-center justify-center gap-3 active:scale-[0.985] disabled:opacity-60 disabled:cursor-not-allowed transition-all group cursor-pointer"
                  style={{
                    backgroundColor: '#ffffff',
                    color: '#000000',
                    boxShadow: '8px 14px 24px -2px rgba(0,0,0,0.5), inset 2px 2px 4px rgba(255,255,255,1), inset -3px -3px 6px rgba(15,15,17,0.15)'
                  }}
                >
                  {loading ? (
                    <div className="flex items-center gap-2">
                      <svg className="w-5 h-5 animate-spin text-black" viewBox="0 0 24 24" fill="none">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      <span style={{ color: '#000000', fontWeight: 'bold' }}>ĐANG ĐĂNG NHẬP...</span>
                    </div>
                  ) : (
                    <>
                      <span style={{ color: '#000000', fontWeight: 'bold' }}>ĐĂNG NHẬP VÀO FITHUB</span>
                      <svg className="w-5 h-5 fill-none group-hover:translate-x-1 transition-transform" style={{ stroke: '#000000', strokeWidth: 2.5 }} viewBox="0 0 24 24">
                        <line x1="5" y1="12" x2="19" y2="12" />
                        <polyline points="12 5 19 12 12 19" />
                      </svg>
                    </>
                  )}
                </button>
              </form>

              {/* Thông tin hỗ trợ & Giờ mở cửa trực quan - Nổi bật, tương phản cao */}
              <div
                className="info-footer-box mt-6 p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs font-mono-code transition-all"
                style={{
                  backgroundColor: '#23252d',
                  border: '1px solid rgba(255, 255, 255, 0.16)',
                  boxShadow: '0 4px 14px rgba(0,0,0,0.35), inset 1px 1px 2px rgba(255,255,255,0.08)'
                }}
              >
                <div className="flex items-center gap-2">
                  <span className="text-amber-400 text-sm">🕒</span>
                  <span style={{ color: '#d4d4d8', fontWeight: 500 }}>Giờ mở cửa:</span>
                  <span style={{ color: '#ffffff', fontWeight: 700, letterSpacing: '0.02em' }}>
                    06:00 - 22:00
                  </span>
                </div>
                <div className="hidden sm:block h-4 w-[1px] bg-white/20" />
                <div className="flex items-center gap-2">
                  <span className="text-emerald-400 text-sm">📞</span>
                  <span style={{ color: '#d4d4d8', fontWeight: 500 }}>Hotline:</span>
                  <a
                    href="tel:19006868"
                    style={{ color: '#ffffff', fontWeight: 700, letterSpacing: '0.02em' }}
                    className="hover:underline hover:text-emerald-300 transition-colors"
                  >
                    1900 6868
                  </a>
                </div>
              </div>

              {/* Đường dẫn đăng ký hội viên */}
              <div className="mt-6 text-center">
                <span className="font-body text-[13px] text-[#858386]">
                  Chưa có tài khoản hội viên?{' '}
                </span>
                <Link
                  to="/register"
                  className="font-mono-code text-[12px] text-white font-semibold hover:underline underline-offset-4 tracking-tight"
                  style={{ color: '#ffffff' }}
                >
                  ĐĂNG KÝ HỘI VIÊN MỚI →
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* ================= CHÂN TRANG HỆ THỐNG ================= */}
        <footer className="mt-12 lg:mt-16 pt-6 border-t border-[#e8e8ea] flex flex-col md:flex-row items-center justify-between text-[#5d5e63] gap-4">
          <div className="flex flex-wrap items-center justify-center md:justify-start gap-4 sm:gap-6 font-mono-code text-[10px] sm:text-[11px] font-medium">
            <span>© 2026 FITHUB GYM MANAGEMENT</span>
            <span>•</span>
            <span>TRUNG TÂM THỂ THAO CAO CẤP</span>
            <span>•</span>
            <span>HỆ THỐNG QUẢN LÝ TẬP LUYỆN</span>
          </div>
          <div className="flex flex-wrap items-center justify-center md:justify-end gap-5 sm:gap-6 font-mono-code text-[10px] sm:text-[11px] font-medium">
            <button
              type="button"
              onClick={() => setShowForgotModal(true)}
              className="hover:text-black transition-colors"
            >
              HỖ TRỢ TÀI KHOẢN
            </button>
            <span className="hover:text-black transition-colors">
              HOTLINE: 1900 6868
            </span>
            <span className="hover:text-black transition-colors">
              EMAIL: HOTRO@FITHUB.VN
            </span>
          </div>
        </footer>
      </div>
    </div>
  )
}
