import { useRef, useState } from 'react'
import { useAppData } from '../context/AppDataContext'

function compressImage(file) {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => {
      const scale = Math.min(1, 512 / Math.max(image.naturalWidth, image.naturalHeight))
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
      const context = canvas.getContext('2d')
      if (!context) {
        URL.revokeObjectURL(objectUrl)
        reject(new Error('Trình duyệt không thể xử lý ảnh này.'))
        return
      }
      context.drawImage(image, 0, 0, canvas.width, canvas.height)
      canvas.toBlob((blob) => {
        URL.revokeObjectURL(objectUrl)
        if (!blob) {
          reject(new Error('Không thể lưu ảnh. Hãy thử một ảnh khác.'))
          return
        }
        const reader = new FileReader()
        reader.onload = () => resolve(reader.result)
        reader.onerror = () => reject(new Error('Không thể đọc ảnh vừa chọn.'))
        reader.readAsDataURL(blob)
      }, 'image/jpeg', 0.84)
    }
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl)
      reject(new Error('Không thể mở ảnh này. Hãy chọn JPG, PNG hoặc WebP.'))
    }
    image.src = objectUrl
  })
}

export default function ProfileAvatar({ role, name, fallbackSrc, size = 40, className = '' }) {
  const { profileAvatars, setProfileAvatar } = useAppData()
  const inputRef = useRef(null)
  const [error, setError] = useState('')
  const avatar = profileAvatars[role]

  const handleFile = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setError('Vui lòng chọn một tệp hình ảnh.')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Ảnh cần nhỏ hơn 5 MB. Hãy chọn ảnh khác.')
      return
    }
    try {
      setError('')
      const optimized = await compressImage(file)
      setProfileAvatar(role, optimized)
    } catch (uploadError) {
      setError(uploadError.message || 'Không thể cập nhật ảnh đại diện.')
    }
  }

  return <div className={`profile-avatar-control ${className}`} style={{ '--avatar-size': `${size}px` }}>
    <button className="profile-avatar-button" type="button" onClick={() => inputRef.current?.click()} aria-label={`Đổi ảnh đại diện của ${name}`} title="Đổi ảnh đại diện">
      <span className="profile-avatar-initial" aria-hidden="true">{name?.trim()?.charAt(0)?.toUpperCase() || '?'}</span>
      {(avatar || fallbackSrc) && <img src={avatar || fallbackSrc} alt="" onError={(event) => { event.currentTarget.style.display = 'none' }} />}
      <span className="profile-avatar-edit" aria-hidden="true">✎</span>
    </button>
    <input ref={inputRef} className="profile-avatar-input" type="file" accept="image/*" onChange={handleFile} aria-label="Chọn ảnh đại diện" />
    {error && <span className="profile-avatar-error" role="alert">{error}</span>}
  </div>
}
