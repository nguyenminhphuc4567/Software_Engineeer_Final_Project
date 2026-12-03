export const AVATAR_MAX_BYTES = 5 * 1024 * 1024 // FR-04: dưới 5MB
export const AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp']
export const AVATAR_SIZE = 512

// Trả về chuỗi lỗi, hoặc '' nếu hợp lệ
export function validateAvatarFile(file) {
  if (!AVATAR_TYPES.includes(file.type)) return 'Chỉ hỗ trợ ảnh JPG, PNG hoặc WebP.'
  if (file.size > AVATAR_MAX_BYTES) return 'Ảnh cần nhỏ hơn 5 MB. Hãy chọn ảnh khác.'
  return ''
}

// Cắt vuông ở giữa, thu nhỏ tối đa 512px, trả về data URL (JPEG)
export function compressAvatar(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()

    img.onload = () => {
      URL.revokeObjectURL(url)
      try {
        const side = Math.min(img.naturalWidth, img.naturalHeight)
        const sx = (img.naturalWidth - side) / 2
        const sy = (img.naturalHeight - side) / 2
        const out = Math.min(AVATAR_SIZE, side)

        const canvas = document.createElement('canvas')
        canvas.width = out
        canvas.height = out
        const ctx = canvas.getContext('2d')
        ctx.fillStyle = '#ffffff' // PNG trong suốt sẽ có nền trắng thay vì đen
        ctx.fillRect(0, 0, out, out)
        ctx.drawImage(img, sx, sy, side, side, 0, 0, out, out)

        resolve(canvas.toDataURL('image/jpeg', 0.85))
      } catch {
        reject(new Error('Không thể xử lý ảnh này. Hãy thử một ảnh khác.'))
      }
    }

    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Không thể mở ảnh này. Hãy chọn JPG, PNG hoặc WebP.'))
    }

    img.src = url
  })
}
