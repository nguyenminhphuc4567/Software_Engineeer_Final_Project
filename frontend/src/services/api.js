export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080').replace(
  /\/$/,
  '',
)

export async function checkApiHealth() {
  const controller = new AbortController()
  const timeout = window.setTimeout(() => controller.abort(), 5000)
  try {
    const response = await fetch(`${API_BASE_URL}/api/health`, {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    })
    if (!response.ok) throw new Error(`Server trả về ${response.status}`)
    const result = await response.json()
    if (result.status !== 'OK') throw new Error('Health check trả về trạng thái không hợp lệ')
    return result
  } finally {
    window.clearTimeout(timeout)
  }
}
