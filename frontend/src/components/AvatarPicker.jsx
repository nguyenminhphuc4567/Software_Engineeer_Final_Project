import { useRef, useState } from 'react'
import DefaultAvatar from './DefaultAvatar'
import { compressAvatar, validateAvatarFile } from '../utils/avatar'

export default function AvatarPicker({ value, onChange }) {
  const inputRef = useRef(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const handleFile = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    const problem = validateAvatarFile(file)
    if (problem) {
      setError(problem)
      return
    }
    try {
      setBusy(true)
      setError('')
      onChange(await compressAvatar(file))
    } catch (err) {
      setError(err.message || 'Không thể xử lý ảnh này.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mb-4 flex items-center gap-4 rounded-2xl border border-slate-800 bg-slate-950/60 p-3">
      <div className="h-20 w-20 flex-shrink-0 overflow-hidden rounded-full border-2 border-slate-700">
        {value ? (
          <img src={value} alt="Ảnh đại diện đã chọn" className="h-full w-full object-cover" />
        ) : (
          <DefaultAvatar />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-slate-200">
          Ảnh đại diện <span className="font-normal text-slate-500">(không bắt buộc)</span>
        </p>
        <p className="mt-0.5 text-sm text-slate-500">
          JPG, PNG hoặc WebP, dưới 5 MB. Bỏ qua thì hệ thống dùng ảnh mặc định.
        </p>

        <div className="mt-2 flex gap-2">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={busy}
            className="rounded-full bg-slate-800 px-4 py-1.5 text-sm font-semibold text-slate-200 transition hover:bg-slate-700 disabled:opacity-50"
          >
            {busy ? 'Đang xử lý...' : value ? 'Đổi ảnh' : 'Chọn ảnh'}
          </button>
          {value && (
            <button
              type="button"
              onClick={() => onChange('')}
              className="rounded-full px-3 py-1.5 text-sm font-semibold text-rose-400 transition hover:bg-rose-500/10"
            >
              Xóa
            </button>
          )}
        </div>

        {error && (
          <p role="alert" className="mt-2 text-sm text-rose-400">
            ⚠️ {error}
          </p>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleFile}
        style={{ display: 'none' }}
        aria-label="Chọn ảnh đại diện"
      />
    </div>
  )
}
