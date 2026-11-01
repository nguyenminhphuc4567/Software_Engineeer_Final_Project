// Ảnh đại diện mặc định: hình bóng người trên nền xám (giống Facebook)
export default function DefaultAvatar({ className = '' }) {
  return (
    <svg
      className={className}
      viewBox="0 0 128 128"
      width="100%"
      height="100%"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <rect width="128" height="128" fill="#cfd3d9" />
      <circle cx="64" cy="48" r="22" fill="#f4f5f7" />
      <path d="M18 128c0-27 20-44 46-44s46 17 46 44z" fill="#f4f5f7" />
    </svg>
  )
}