import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useAppData } from '../context/AppDataContext'
import { api } from '../services/http'
import { compressAvatar, validateAvatarFile } from '../utils/avatar'
import DefaultAvatar from './DefaultAvatar'
import '../styles/avatar.css'

const ROLE_LABEL = { MEMBER: 'Hội viên', PT: 'Huấn luyện viên', STAFF: 'Quản trị viên' }

export default function ProfileAvatar({
  role,
  name,
  fallbackSrc,
  size = 40,
  className = '',
  editable = true,
}) {
  const { profileAvatars, setProfileAvatar } = useAppData()

  const [serverAvatar, setServerAvatar] = useState(fallbackSrc || '')
  const customAvatar = role === 'PT' ? '' : profileAvatars?.[role] || ''
  const src = role === 'PT' ? serverAvatar : customAvatar || fallbackSrc || ''
  const hasCustomAvatar = role === 'PT' ? Boolean(serverAvatar) : Boolean(customAvatar)

  const [brokenSrc, setBrokenSrc] = useState('') // ảnh lỗi thì quay về ảnh mặc định
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState(null) // { type: 'error' | 'success', text }

  const triggerRef = useRef(null)
  const dialogRef = useRef(null)
  const closeRef = useRef(null)
  const inputRef = useRef(null)

  const showImage = Boolean(src) && brokenSrc !== src
  const displayName = name || 'Người dùng'

  const close = useCallback(() => setOpen(false), [])

  useEffect(() => setServerAvatar(fallbackSrc || ''), [fallbackSrc])
  useEffect(() => setBrokenSrc(''), [src])

  // Khung xem ảnh: khóa cuộn trang, đóng bằng ESC, giữ focus trong khung, trả focus khi đóng
  useEffect(() => {
    if (!open) return undefined
    const trigger = triggerRef.current
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeRef.current?.focus()

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        close()
        return
      }
      if (e.key === 'Tab' && dialogRef.current) {
        const items = dialogRef.current.querySelectorAll('button:not([disabled])')
        if (!items.length) return
        const first = items[0]
        const last = items[items.length - 1]
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = prevOverflow
      trigger?.focus()
    }
  }, [open, close])

  const handleFile = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = '' // cho phép chọn lại cùng một file
    if (!file) return

    const problem = validateAvatarFile(file)
    if (problem) {
      setMessage({ type: 'error', text: problem })
      return
    }
    try {
      setBusy(true)
      setMessage(null)
      const dataUrl = await compressAvatar(file)
      if (role === 'PT') {
        const result = await api.updatePtAvatar(dataUrl)
        setServerAvatar(result.avatar || '')
      } else {
        setProfileAvatar(role, dataUrl)
      }
      setMessage({ type: 'success', text: 'Đã cập nhật ảnh đại diện.' })
    } catch (err) {
      setMessage({ type: 'error', text: err.message || 'Không thể cập nhật ảnh đại diện.' })
    } finally {
      setBusy(false)
    }
  }

  const handleRemove = async () => {
    if (!window.confirm('Xóa ảnh đại diện và quay về ảnh mặc định?')) return
    try {
      setBusy(true)
      setMessage(null)
      if (role === 'PT') {
        await api.updatePtAvatar('')
        setServerAvatar('')
      } else {
        setProfileAvatar(role, '')
      }
      setMessage({ type: 'success', text: 'Đã xóa ảnh đại diện.' })
    } catch (err) {
      setMessage({ type: 'error', text: err.message || 'Không thể xóa ảnh đại diện.' })
    } finally {
      setBusy(false)
    }
  }

  const openViewer = () => {
    setMessage(null)
    setOpen(true)
  }

  return (
    <div className={`pav ${className}`} style={{ '--avatar-size': `${size}px` }}>
      <button
        ref={triggerRef}
        type="button"
        className="pav-btn"
        onClick={openViewer}
        aria-label={`Xem ảnh đại diện của ${displayName}`}
        title="Xem ảnh đại diện"
      >
        {showImage ? (
          <img key={src} className="pav-media" src={src} alt="" onError={() => setBrokenSrc(src)} />
        ) : (
          <DefaultAvatar />
        )}
      </button>

      {open &&
        createPortal(
          <div className="pav-overlay" onClick={close}>
            <div
              ref={dialogRef}
              className="pav-dialog"
              role="dialog"
              aria-modal="true"
              aria-label={`Ảnh đại diện của ${displayName}`}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                ref={closeRef}
                type="button"
                className="pav-close"
                onClick={close}
                aria-label="Đóng"
              >
                ✕
              </button>

              <div className="pav-stage">
                {showImage ? (
                  <img
                    key={src}
                    className="pav-media"
                    src={src}
                    alt={`Ảnh đại diện của ${displayName}`}
                    onError={() => setBrokenSrc(src)}
                  />
                ) : (
                  <DefaultAvatar />
                )}
              </div>

              <h2 className="pav-name">{displayName}</h2>
              <p className="pav-role">{ROLE_LABEL[role] || ''}</p>

              {editable && (
                <div className="pav-actions">
                  <button
                    type="button"
                    className="pav-action pav-action--primary"
                    onClick={() => inputRef.current?.click()}
                    disabled={busy}
                  >
                    {busy ? 'Đang xử lý...' : hasCustomAvatar ? 'Đổi ảnh đại diện' : 'Tải ảnh lên'}
                  </button>
                  {hasCustomAvatar && (
                    <button
                      type="button"
                      className="pav-action pav-action--danger"
                      onClick={handleRemove}
                      disabled={busy}
                    >
                      Xóa ảnh
                    </button>
                  )}
                </div>
              )}

              {message && (
                <p
                  className={`pav-msg pav-msg--${message.type}`}
                  role={message.type === 'error' ? 'alert' : 'status'}
                >
                  {message.type === 'error' ? '⚠️' : '✓'} {message.text}
                </p>
              )}

              <input
                ref={inputRef}
                className="pav-file"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFile}
                aria-label="Chọn ảnh đại diện"
              />
            </div>
          </div>,
          document.body,
        )}
    </div>
  )
}
