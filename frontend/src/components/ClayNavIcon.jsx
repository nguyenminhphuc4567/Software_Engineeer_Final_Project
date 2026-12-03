/**
 * Bộ biểu tượng điều hướng Claymorphism đồng bộ theme Concrete của FitHub
 * Thiết kế thủ công dạng 3D đất sét mềm, bóng đổ và điểm sáng nổi,
 * tương thích mượt mà ở cả trạng thái thường (nền sáng) và active (nền than đen).
 */
export default function ClayNavIcon({ name, active = false, size = 22, className = '' }) {
  const s = active ? 'act' : 'norm'
  const filterId = `clayShadow_${s}`

  const renderIcon = () => {
    switch (name) {
      case 'home':
        // 1. Tổng quan: Ngôi nhà claymorphism
        return (
          <g filter={`url(#${filterId})`}>
            {/* Ống khói */}
            <rect x="20" y="6.5" width="3.8" height="6.5" rx="1.8" fill={`url(#homeRoof_${s})`} />
            {/* Thân nhà bo tròn */}
            <rect x="6.5" y="13.5" width="19" height="13.5" rx="4" fill={`url(#homeBody_${s})`} />
            {/* Mái nhà vát mềm */}
            <path
              d="M4 14C3.2 13.2 3.6 12 4.6 11.1L14.7 3.5C15.5 2.9 16.5 2.9 17.3 3.5L27.4 11.1C28.4 12 28.8 13.2 28 14C27.2 14.8 25.9 14.5 25 13.7L16 6.8L7 13.7C6.1 14.5 4.8 14.8 4 14Z"
              fill={`url(#homeRoof_${s})`}
            />
            {/* Cửa sổ áp mái */}
            <circle
              cx="16"
              cy="11.2"
              r="1.8"
              fill={active ? '#18181b' : '#a8a092'}
              fillOpacity={active ? '0.35' : '0.45'}
            />
            {/* Cửa chính ngọc lục bảo */}
            <rect
              x="12.5"
              y="17.5"
              width="7"
              height="9.5"
              rx="2.8"
              fill={`url(#clayEmerald_${s})`}
            />
            <circle cx="17.2" cy="22" r="0.8" fill="#ffffff" fillOpacity="0.95" />
          </g>
        )

      case 'search':
        // 2. Khám phá HLV: Kính lúp claymorphism
        return (
          <g filter={`url(#${filterId})`}>
            {/* Tay cầm chéo */}
            <rect
              x="18"
              y="19"
              width="4.8"
              height="10.5"
              rx="2.4"
              transform="rotate(-45 18 19)"
              fill={`url(#searchHandle_${s})`}
            />
            {/* Vành kính lúp nổi */}
            <circle cx="13" cy="13" r="8.8" fill={`url(#searchRim_${s})`} />
            {/* Rãnh bóng kính */}
            <circle
              cx="13"
              cy="13"
              r="6"
              fill={active ? '#18181b' : '#887f6e'}
              fillOpacity="0.22"
            />
            {/* Tròng kính ngọc lục bảo bóng bẩy */}
            <circle cx="13" cy="13" r="5.4" fill={`url(#clayEmerald_${s})`} />
            {/* Vệt sáng bóng */}
            <ellipse
              cx="11.2"
              cy="10.8"
              rx="2"
              ry="1.2"
              transform="rotate(-30 11.2 10.8)"
              fill="#ffffff"
              fillOpacity="0.85"
            />
          </g>
        )

      case 'clock':
        // 3. Đặt lịch tập: Đồng hồ claymorphism
        return (
          <g filter={`url(#${filterId})`}>
            {/* Vành đồng hồ */}
            <circle cx="16" cy="16" r="11.5" fill={`url(#clockRim_${s})`} />
            {/* Mặt đồng hồ hơi lõm */}
            <circle cx="16" cy="16" r="8.5" fill={`url(#clockFace_${s})`} />
            {/* Các điểm giờ */}
            <circle cx="16" cy="9.5" r="0.8" fill="#a8a092" fillOpacity="0.5" />
            <circle cx="22.5" cy="16" r="0.8" fill="#a8a092" fillOpacity="0.5" />
            <circle cx="16" cy="22.5" r="0.8" fill="#a8a092" fillOpacity="0.5" />
            <circle cx="9.5" cy="16" r="0.8" fill="#a8a092" fillOpacity="0.5" />
            {/* Kim giờ (hướng 10h) */}
            <line
              x1="16"
              y1="16"
              x2="11.5"
              y2="12.5"
              stroke={`url(#clayEmerald_${s})`}
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            {/* Kim phút (hướng 2h) */}
            <line
              x1="16"
              y1="16"
              x2="21"
              y2="12"
              stroke={`url(#clayEmerald_${s})`}
              strokeWidth="2"
              strokeLinecap="round"
            />
            {/* Chốt tâm */}
            <circle cx="16" cy="16" r="1.6" fill={active ? '#18181b' : '#27272a'} />
            <circle cx="15.5" cy="15.5" r="0.5" fill="#ffffff" fillOpacity="0.9" />
          </g>
        )

      case 'calendar':
        // 4. Lịch của tôi: Cuốn lịch claymorphism
        return (
          <g filter={`url(#${filterId})`}>
            {/* Tờ lịch */}
            <rect x="5.5" y="7.5" width="21" height="19" rx="4.2" fill={`url(#calBody_${s})`} />
            {/* Thanh kẹp phía trên */}
            <path
              d="M5.5 12C5.5 9.5 7.5 7.5 10 7.5H22C24.5 7.5 26.5 9.5 26.5 12V14.5H5.5V12Z"
              fill={`url(#clayEmerald_${s})`}
            />
            {/* Khuyên gắn lịch */}
            <rect x="9.5" y="4.5" width="2.6" height="5.5" rx="1.3" fill={`url(#calRing_${s})`} />
            <rect x="19.9" y="4.5" width="2.6" height="5.5" rx="1.3" fill={`url(#calRing_${s})`} />
            {/* Các ô ngày dạng viên sỏi mềm */}
            <rect
              x="9"
              y="17"
              width="3.2"
              height="2.4"
              rx="1.1"
              fill="#8c8273"
              fillOpacity="0.45"
            />
            <rect
              x="14.4"
              y="17"
              width="3.2"
              height="2.4"
              rx="1.1"
              fill="#8c8273"
              fillOpacity="0.45"
            />
            <rect
              x="19.8"
              y="17"
              width="3.2"
              height="2.4"
              rx="1.1"
              fill="#8c8273"
              fillOpacity="0.45"
            />
            <rect
              x="9"
              y="21"
              width="3.2"
              height="2.4"
              rx="1.1"
              fill="#8c8273"
              fillOpacity="0.45"
            />
            <rect x="14.4" y="21" width="3.2" height="2.4" rx="1.1" fill="#10b981" />
            <rect
              x="19.8"
              y="21"
              width="3.2"
              height="2.4"
              rx="1.1"
              fill="#8c8273"
              fillOpacity="0.45"
            />
          </g>
        )

      case 'bag':
        // 5. Gói hội viên: Túi hàng claymorphism
        return (
          <g filter={`url(#${filterId})`}>
            {/* Quai túi cong vòm */}
            <path
              d="M11.5 11.5V8C11.5 5.5 13.5 3.5 16 3.5C18.5 3.5 20.5 5.5 20.5 8V11.5"
              stroke={`url(#clayEmerald_${s})`}
              strokeWidth="2.6"
              strokeLinecap="round"
            />
            {/* Thân túi căng tròn */}
            <rect x="6.5" y="10.5" width="19" height="16.5" rx="4.2" fill={`url(#bagBody_${s})`} />
            {/* Nút điểm xuyết */}
            <rect x="13.5" y="14" width="5" height="5" rx="2" fill={`url(#clayEmerald_${s})`} />
          </g>
        )

      case 'history':
        // 6. Lịch sử mua hàng: Đồng hồ có túi hàng nhỏ ở góc phải dưới
        return (
          <g filter={`url(#${filterId})`}>
            {/* Đồng hồ nền (lệch nhẹ sang góc trên-trái) */}
            <circle cx="13.5" cy="13.5" r="9.5" fill={`url(#clockRim_${s})`} />
            <circle cx="13.5" cy="13.5" r="7" fill={`url(#clockFace_${s})`} />
            <line
              x1="13.5"
              y1="13.5"
              x2="10.2"
              y2="10.5"
              stroke={`url(#clayEmerald_${s})`}
              strokeWidth="2"
              strokeLinecap="round"
            />
            <line
              x1="13.5"
              y1="13.5"
              x2="17.2"
              y2="10.5"
              stroke={`url(#clayEmerald_${s})`}
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            <circle cx="13.5" cy="13.5" r="1.3" fill={active ? '#18181b' : '#27272a'} />

            {/* Túi hàng mini ở góc phải dưới */}
            <g>
              {/* Quai túi mini */}
              <path
                d="M20.5 17.5V15.5C20.5 14.5 21.3 13.8 22.2 13.8C23.1 13.8 23.9 14.5 23.9 15.5V17.5"
                stroke={`url(#clayEmerald_${s})`}
                strokeWidth="1.8"
                strokeLinecap="round"
              />
              {/* Thân túi mini */}
              <rect
                x="17"
                y="17"
                width="10.5"
                height="10"
                rx="2.6"
                fill={`url(#bagBody_${s})`}
                stroke={active ? '#18181b' : '#faf9f6'}
                strokeWidth="1.4"
              />
              {/* Nút túi mini */}
              <circle cx="22.2" cy="21.8" r="1.4" fill={`url(#clayEmerald_${s})`} />
            </g>
          </g>
        )

      case 'message':
      default:
        // 7. Phản ánh dịch vụ: Khung tin nhắn claymorphism
        return (
          <g filter={`url(#${filterId})`}>
            {/* Bong bóng chat bo tròn mềm mại có đuôi */}
            <path
              d="M6.5 14C6.5 8.2 10.8 4 16 4C21.2 4 25.5 8.2 25.5 14C25.5 19.8 21.2 24 16 24C14.1 24 12.3 23.4 10.8 22.4L6.8 25C6.1 25.5 5.3 24.9 5.5 24.1L6.3 20.3C5.1 18.5 6.5 15.8 6.5 14Z"
              fill={`url(#msgBody_${s})`}
            />
            {/* 3 chấm tin nhắn dạng đất sét nổi */}
            <circle cx="11.8" cy="14" r="1.7" fill={`url(#clayEmerald_${s})`} />
            <circle cx="16" cy="14" r="1.7" fill={`url(#clayEmerald_${s})`} />
            <circle cx="20.2" cy="14" r="1.7" fill={`url(#clayEmerald_${s})`} />
          </g>
        )
    }
  }

  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      className={`clay-icon clay-${name} ${active ? 'is-active' : ''} ${className}`}
      style={{ display: 'block', overflow: 'visible', flexShrink: 0 }}
    >
      <defs>
        {/* Bóng đổ đặc trưng Claymorphism */}
        <filter id={`clayShadow_${s}`} x="-20%" y="-20%" width="140%" height="145%">
          <feDropShadow
            dx="0"
            dy={active ? '1' : '1.5'}
            stdDeviation={active ? '1.2' : '1.2'}
            floodColor={active ? '#000000' : '#18181b'}
            floodOpacity={active ? '0.45' : '0.22'}
          />
        </filter>

        {/* Gradient màu lục bảo đặc trưng FitHub */}
        <radialGradient id={`clayEmerald_${s}`} cx="35%" cy="30%" r="65%">
          <stop offset="0%" stopColor="#a7f3d0" />
          <stop offset="45%" stopColor="#34d399" />
          <stop offset="85%" stopColor="#10b981" />
          <stop offset="100%" stopColor="#047857" />
        </radialGradient>

        {/* Gradient mái nhà */}
        <radialGradient id={`homeRoof_${s}`} cx="35%" cy="25%" r="75%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="35%" stopColor={active ? '#f5f2eb' : '#d8d1c3'} />
          <stop offset="85%" stopColor={active ? '#d9d3c5' : '#b0a796'} />
          <stop offset="100%" stopColor={active ? '#b8b0a0' : '#887f6e'} />
        </radialGradient>

        {/* Gradient thân nhà */}
        <radialGradient id={`homeBody_${s}`} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity={active ? '1' : '0.9'} />
          <stop offset="35%" stopColor={active ? '#ffffff' : '#eee9df'} />
          <stop offset="85%" stopColor={active ? '#e4ded2' : '#c8c0b2'} />
          <stop offset="100%" stopColor={active ? '#c8c0b2' : '#9c9486'} />
        </radialGradient>

        {/* Gradient vành kính lúp */}
        <radialGradient id={`searchRim_${s}`} cx="32%" cy="25%" r="75%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="35%" stopColor={active ? '#ffffff' : '#f0ece3'} />
          <stop offset="85%" stopColor={active ? '#ded8cc' : '#c4bcb0'} />
          <stop offset="100%" stopColor={active ? '#bbb2a2' : '#948a7c'} />
        </radialGradient>

        {/* Gradient cán kính lúp (gỗ ấm) */}
        <linearGradient id={`searchHandle_${s}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.9" />
          <stop offset="25%" stopColor={active ? '#d4b792' : '#c29d72'} />
          <stop offset="80%" stopColor={active ? '#9c7347' : '#8a6237'} />
          <stop offset="100%" stopColor={active ? '#6b4d2b' : '#573d22'} />
        </linearGradient>

        {/* Gradient vành đồng hồ */}
        <radialGradient id={`clockRim_${s}`} cx="32%" cy="25%" r="75%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="35%" stopColor={active ? '#ffffff' : '#f2eee6'} />
          <stop offset="85%" stopColor={active ? '#ded8cc' : '#c8c0b2'} />
          <stop offset="100%" stopColor={active ? '#bbb2a2' : '#9c9486'} />
        </radialGradient>

        {/* Gradient mặt đồng hồ */}
        <radialGradient id={`clockFace_${s}`} cx="40%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="70%" stopColor={active ? '#f5f2eb' : '#ede8de'} />
          <stop offset="100%" stopColor={active ? '#e0dacd' : '#d8d1c3'} />
        </radialGradient>

        {/* Gradient thân lịch */}
        <radialGradient id={`calBody_${s}`} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="35%" stopColor={active ? '#ffffff' : '#f5f2eb'} />
          <stop offset="85%" stopColor={active ? '#ded8cc' : '#cec7ba'} />
          <stop offset="100%" stopColor={active ? '#bbb2a2' : '#a39c8f'} />
        </radialGradient>

        {/* Gradient khuyên lịch */}
        <radialGradient id={`calRing_${s}`} cx="30%" cy="25%" r="70%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="60%" stopColor="#a8a29a" />
          <stop offset="100%" stopColor="#57534e" />
        </radialGradient>

        {/* Gradient túi hàng */}
        <radialGradient id={`bagBody_${s}`} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="35%" stopColor={active ? '#ffffff' : '#ede8de'} />
          <stop offset="85%" stopColor={active ? '#ded8cc' : '#c8c0b2'} />
          <stop offset="100%" stopColor={active ? '#bbb2a2' : '#9c9486'} />
        </radialGradient>

        {/* Gradient bong bóng tin nhắn */}
        <radialGradient id={`msgBody_${s}`} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="35%" stopColor={active ? '#ffffff' : '#f2eee6'} />
          <stop offset="85%" stopColor={active ? '#ded8cc' : '#c8c0b2'} />
          <stop offset="100%" stopColor={active ? '#bbb2a2' : '#9c9486'} />
        </radialGradient>
      </defs>

      {renderIcon()}
    </svg>
  )
}
