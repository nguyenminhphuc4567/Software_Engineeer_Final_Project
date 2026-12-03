import { useCallback, useEffect, useState } from 'react'
import { API_BASE_URL, checkApiHealth } from '../services/api'

export default function ApiHealthStatus() {
  const [status, setStatus] = useState('checking')
  const [lastChecked, setLastChecked] = useState(null)
  const [retrying, setRetrying] = useState(false)

  const refresh = useCallback(async () => {
    setRetrying(true)
    try {
      await checkApiHealth()
      setStatus('online')
    } catch {
      setStatus('offline')
    } finally {
      setLastChecked(new Date())
      setRetrying(false)
    }
  }, [])

  useEffect(() => {
    const initialCheck = window.setTimeout(refresh, 0)
    const interval = window.setInterval(refresh, 30000)
    return () => {
      window.clearTimeout(initialCheck)
      window.clearInterval(interval)
    }
  }, [refresh])

  const label =
    status === 'online'
      ? 'API server đang hoạt động'
      : status === 'offline'
        ? 'Chưa kết nối API server'
        : 'Đang kiểm tra API server'
  const checkedLabel = lastChecked
    ? `Kiểm tra lúc ${lastChecked.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}`
    : API_BASE_URL

  return (
    <div
      className={`api-health-status is-${status}`}
      title={`${label} · ${checkedLabel} · ${API_BASE_URL}`}
    >
      <span className="api-health-dot" aria-hidden="true" />
      <span className="api-health-label">{label}</span>
      {status === 'offline' && (
        <button
          type="button"
          onClick={refresh}
          disabled={retrying}
          aria-label="Thử kết nối lại API server"
        >
          ↻
        </button>
      )}
    </div>
  )
}
