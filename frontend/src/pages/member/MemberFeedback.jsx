import { useEffect, useRef, useState } from 'react'
import { api } from '../../services/http'
import { useAuth } from '../../context/AuthContext'
import { fmtDate } from '../../utils/datetime'

export default function MemberFeedback() {
  const { user } = useAuth()
  const [messages, setMessages] = useState([])
  const [content, setContent] = useState('')
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState(null)
  const endRef = useRef(null)

  const loadMessages = async () => {
    try {
      const res = await api.feedbackMessages()
      setMessages(Array.isArray(res) ? res : [])
      setError(null)
    } catch (err) {
      setError(err.message || 'Không thể tải lịch sử phản ánh.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadMessages()
    const timer = setInterval(loadMessages, 8000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const handleSend = async (e) => {
    e.preventDefault()
    if (!content.trim() || sending) return

    const text = content.trim()
    setContent('')
    setSending(true)
    try {
      const saved = await api.sendFeedbackMessage(text)
      setMessages((prev) => [...prev, saved])
      setError(null)
    } catch (err) {
      setError(err.message || 'Không thể gửi phản ánh. Vui lòng thử lại.')
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="page-container" style={{ maxWidth: 900, margin: '0 auto', padding: '24px 16px' }}>
      <div className="page-header" style={{ marginBottom: 20 }}>
        <h1 style={{ fontSize: 24, fontWeight: 800, color: '#f8fafc', margin: '0 0 6px 0' }}>
          💬 Phản ánh & Góp ý dịch vụ phòng tập
        </h1>
        <p style={{ fontSize: 14, color: '#94a3b8', margin: 0 }}>
          Gửi ý kiến trực tiếp đến bộ phận Quản lý & Nhân viên FitHub (vệ sinh, thiết bị, gói tập, thái độ phục vụ).
        </p>
      </div>

      <div
        style={{
          background: 'rgba(15, 23, 42, 0.85)',
          border: '1px solid #334155',
          borderRadius: 16,
          display: 'flex',
          flexDirection: 'column',
          height: '68vh',
          minHeight: 500,
          overflow: 'hidden',
          boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.3)',
        }}
      >
        {/* Chat header */}
        <div
          style={{
            padding: '14px 20px',
            borderBottom: '1px solid #334155',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: 'rgba(30, 41, 59, 0.6)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: '50%',
                background: '#10b981',
                color: '#0f172a',
                display: 'grid',
                placeItems: 'center',
                fontWeight: 800,
              }}
            >
              ⚡
            </div>
            <div>
              <strong style={{ color: '#fff', fontSize: 14, display: 'block' }}>Hộp thư phản ánh Hội viên</strong>
              <span style={{ fontSize: 12, color: '#10b981' }}>● Bộ phận Staff trực tuyến</span>
            </div>
          </div>
          <button
            onClick={loadMessages}
            style={{
              background: 'transparent',
              border: '1px solid #475569',
              color: '#cbd5e1',
              borderRadius: 8,
              padding: '6px 12px',
              fontSize: 12,
              cursor: 'pointer',
            }}
          >
            ↻ Làm mới
          </button>
        </div>

        {/* Message stream */}
        <div style={{ flex: 1, overflowY: 'auto', padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
          {loading && (
            <div style={{ textAlign: 'center', color: '#94a3b8', margin: 'auto', fontSize: 14 }}>
              Đang tải tin nhắn phản ánh…
            </div>
          )}

          {!loading && messages.length === 0 && (
            <div style={{ textAlign: 'center', color: '#64748b', margin: 'auto', maxWidth: 400 }}>
              <div style={{ fontSize: 36, marginBottom: 8 }}>📝</div>
              <p style={{ color: '#cbd5e1', fontWeight: 600, margin: '0 0 4px 0' }}>Chưa có tin nhắn phản ánh nào</p>
              <p style={{ fontSize: 13, margin: 0 }}>
                Nếu bạn có bất kỳ phản ánh nào về cơ sở vật chất, vệ sinh hay dịch vụ, hãy nhập tin nhắn bên dưới để gửi đến Staff.
              </p>
            </div>
          )}

          {messages.map((m) => {
            const isStaff = m.staffReply || m.isStaffReply
            return (
              <div
                key={m.id}
                style={{
                  alignSelf: isStaff ? 'flex-start' : 'flex-end',
                  maxWidth: '75%',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: isStaff ? 'flex-start' : 'flex-end',
                }}
              >
                <div style={{ fontSize: 11, color: '#94a3b8', marginBottom: 4 }}>
                  {isStaff ? `🛡️ ${m.senderName || 'Nhân viên FitHub'}` : 'Bạn'} · {m.createdAt ? fmtDate(m.createdAt) : ''}
                </div>
                <div
                  style={{
                    padding: '10px 14px',
                    borderRadius: 14,
                    fontSize: 14,
                    lineHeight: 1.5,
                    whiteSpace: 'pre-wrap',
                    wordBreak: 'break-word',
                    background: isStaff ? '#1e293b' : '#10b981',
                    color: isStaff ? '#f1f5f9' : '#042f2e',
                    border: isStaff ? '1px solid #334155' : 'none',
                    fontWeight: isStaff ? 400 : 500,
                  }}
                >
                  {m.content}
                </div>
              </div>
            )
          })}
          <div ref={endRef} />
        </div>

        {error && (
          <div style={{ padding: '8px 16px', background: 'rgba(239, 68, 68, 0.15)', color: '#f87171', fontSize: 13, borderTop: '1px solid rgba(239, 68, 68, 0.3)' }}>
            ⚠️ {error}
          </div>
        )}

        {/* Message input */}
        <form
          onSubmit={handleSend}
          style={{
            padding: 14,
            borderTop: '1px solid #334155',
            display: 'flex',
            gap: 10,
            background: 'rgba(15, 23, 42, 0.95)',
          }}
        >
          <input
            type="text"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Nhập nội dung phản ánh về dịch vụ phòng tập..."
            disabled={sending}
            style={{
              flex: 1,
              background: '#020617',
              border: '1px solid #334155',
              borderRadius: 10,
              padding: '10px 14px',
              color: '#fff',
              fontSize: 14,
              outline: 'none',
            }}
          />
          <button
            type="submit"
            disabled={sending || !content.trim()}
            style={{
              background: '#10b981',
              color: '#022c22',
              fontWeight: 700,
              border: 'none',
              borderRadius: 10,
              padding: '0 18px',
              cursor: sending || !content.trim() ? 'not-allowed' : 'pointer',
              opacity: sending || !content.trim() ? 0.6 : 1,
              fontSize: 14,
            }}
          >
            {sending ? 'Đang gửi…' : 'Gửi phản ánh'}
          </button>
        </form>
      </div>
    </div>
  )
}
