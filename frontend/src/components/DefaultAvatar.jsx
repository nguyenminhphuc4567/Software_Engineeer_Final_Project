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
      <rect width="128" height="128" fill="var(--slate-300)" />
      <circle cx="64" cy="48" r="22" fill="var(--slate-100)" />
      <path d="M18 128c0-27 20-44 46-44s46 17 46 44z" fill="var(--slate-100)" />
    </svg>
  )
}
