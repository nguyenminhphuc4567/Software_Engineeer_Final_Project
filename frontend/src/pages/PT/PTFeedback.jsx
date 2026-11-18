import { useEffect, useRef, useState } from 'react'
import { api } from '../../services/http'
import { useAuth } from '../../context/AuthContext'
import { fmtDate } from '../../utils/datetime'

export default function PTFeedback() {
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
    <main
      className="fb-page pt-feedback min-h-screen p-4 sm:p-6 lg:p-8"
      style={{
        background: 'var(--slate-950, #f4f2ee)',
        color: 'var(--slate-50, #18181b)',
      }}
    >
      <div className="fb-shell mx-auto w-full max-w-5xl space-y-6">
        {/* Header chuẩn FitHub Concrete Theme */}
        <header
          className="fb-page-header flex flex-col gap-3 pb-5 sm:flex-row sm:items-start sm:justify-between"
          style={{ borderBottom: '1px solid var(--slate-700, #d9d5cb)' }}
        >
          <div>
            <p
              className="text-xs font-bold tracking-[.18em] uppercase"
              style={{ color: 'var(--slate-500, #8a8478)' }}
            >
              TRAINER SPACE <span style={{ color: 'var(--slate-400, #6b665c)' }}>•</span> PHẢN ÁNH & HỖ TRỢ
            </p>
            <h1
              className="mt-1 text-2xl font-black tracking-tight sm:text-3xl"
              style={{ color: 'var(--c-white, #18181b)' }}
            >
              Phản ánh & Hỗ trợ Huấn luyện viên
            </h1>
            <p
              className="mt-1 text-sm leading-relaxed"
              style={{ color: 'var(--slate-400, #6b665c)' }}
            >
              Gửi phản ánh trực tiếp đến bộ phận Vận hành & Quản lý FitHub (thiết bị khu PT, lịch tập, điều phối học viên).
            </p>
          </div>
          <div className="flex items-center gap-2 self-start sm:self-auto sm:pt-1">
            <span
              className="inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-xs font-bold"
              style={{
                background: 'var(--slate-800, #ece9e2)',
                border: '1px solid var(--slate-700, #d9d5cb)',
                color: 'var(--c-white, #18181b)',
              }}
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{ background: 'var(--brand-500, #18181b)' }}
              />
              Kênh HLV trực tiếp
            </span>
          </div>
        </header>

        {/* Khung chat phản ánh đồng bộ Concrete Card */}
        <div
          className="flex flex-col overflow-hidden rounded-2xl shadow-sm"
          style={{
            background: 'var(--slate-900, #ffffff)',
            border: '1px solid var(--slate-700, #d9d5cb)',
            height: '70vh',
            minHeight: 520,
            boxShadow: '0 10px 30px -10px rgba(24, 24, 27, 0.08), 0 2px 8px rgba(24, 24, 27, 0.04)',
          }}
        >
          {/* Chat Header */}
          <div
            className="flex items-center justify-between px-5 py-4"
            style={{
              background: 'var(--slate-800, #ece9e2)',
              borderBottom: '1px solid var(--slate-700, #d9d5cb)',
            }}
          >
            <div className="flex items-center gap-3">
              <div>
                <strong
                  className="block text-sm font-bold sm:text-base"
                  style={{ color: 'var(--c-white, #18181b)' }}
                >
                  Hộp thư phản ánh
                </strong>
                <span
                  className="flex items-center gap-1.5 text-xs font-semibold"
                  style={{ color: 'var(--slate-400, #6b665c)' }}
                >
                  <span
                    className="inline-block h-1.5 w-1.5 rounded-full"
                    style={{ background: 'var(--brand-500, #181b19)' }}
                  />
                  Bộ phận Staff trực tuyến
                </span>
              </div>
            </div>
            <button
              onClick={loadMessages}
              className="rounded-xl px-3.5 py-2 text-xs font-bold transition active:scale-95"
              style={{
                background: 'var(--slate-900, #ffffff)',
                border: '1px solid var(--slate-700, #d9d5cb)',
                color: 'var(--c-white, #18181b)',
              }}
              title="Tải lại danh sách tin nhắn"
            >
              ↻ Làm mới
            </button>
          </div>

          {/* Message Stream */}
          <div
            className="flex flex-1 flex-col gap-4 overflow-y-auto p-4 sm:p-6"
            style={{ background: 'var(--slate-900, #ffffff)' }}
          >
            {loading && (
              <div
                className="m-auto text-center text-sm font-medium"
                style={{ color: 'var(--slate-400, #6b665c)' }}
              >
                Đang tải tin nhắn phản ánh…
              </div>
            )}

            {!loading && messages.length === 0 && (
              <div className="m-auto max-w-md py-8 text-center">
                <div className="mb-2 text-4xl">📋</div>
                <p
                  className="text-base font-bold"
                  style={{ color: 'var(--c-white, #18181b)' }}
                >
                  Chưa có tin nhắn phản ánh nào
                </p>
                <p
                  className="mt-1 text-xs leading-relaxed"
                  style={{ color: 'var(--slate-400, #6b665c)' }}
                >
                  Nếu có vấn đề về thiết bị tập luyện, lịch làm việc hoặc cần hỗ trợ từ Staff,
                  bạn hãy gửi tin nhắn tại đây.
                </p>
              </div>
            )}

            {messages.map((m) => {
              const isStaff = m.staffReply || m.isStaffReply
              return (
                <div
                  key={m.id}
                  className={`flex flex-col ${
                    isStaff ? 'self-start items-start' : 'self-end items-end'
                  }`}
                  style={{ maxWidth: '82%' }}
                >
                  <div
                    className="mb-1 text-[11px] font-medium"
                    style={{ color: 'var(--slate-400, #6b665c)' }}
                  >
                    {isStaff ? ` ${m.senderName || 'Nhân viên FitHub'}` : 'Bạn (HLV)'} ·{' '}
                    {m.createdAt ? fmtDate(m.createdAt) : ''}
                  </div>
                  <div
                    className="rounded-2xl p-3.5 text-sm leading-relaxed whitespace-pre-wrap break-words"
                    style={
                      isStaff
                        ? {
                            background: 'var(--slate-800, #ece9e2)',
                            color: 'var(--c-white, #18181b)',
                            border: '1px solid var(--slate-700, #d9d5cb)',
                            borderTopLeftRadius: 4,
                            boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)',
                          }
                        : {
                            background: 'var(--brand-500, #18181b)',
                            color: 'var(--brand-ink, #ffffff)',
                            borderTopRightRadius: 4,
                            boxShadow: '0 2px 8px rgba(24, 24, 27, 0.15)',
                            fontWeight: 500,
                          }
                    }
                  >
                    {m.content}
                  </div>
                </div>
              )
            })}
            <div ref={endRef} />
          </div>

          {error && (
            <div
              className="flex items-center gap-2 px-5 py-2.5 text-xs font-semibold"
              style={{
                background: '#fef2f2',
                color: '#b91c1c',
                borderTop: '1px solid #fecaca',
              }}
            >
              ⚠️ {error}
            </div>
          )}

          {/* Message Input Form */}
          <form
            onSubmit={handleSend}
            className="flex gap-2 p-3.5 sm:p-4"
            style={{
              background: 'var(--slate-800, #ece9e2)',
              borderTop: '1px solid var(--slate-700, #d9d5cb)',
            }}
          >
            <input
              type="text"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Nhập nội dung phản ánh hoặc yêu cầu hỗ trợ..."
              disabled={sending}
              className="flex-1 rounded-xl px-4 py-3 text-sm outline-none transition"
              style={{
                background: 'var(--slate-900, #ffffff)',
                border: '1px solid var(--slate-700, #d9d5cb)',
                color: 'var(--c-white, #18181b)',
              }}
            />
            <button
              type="submit"
              disabled={sending || !content.trim()}
              className="rounded-xl px-5 py-3 text-sm font-bold transition active:scale-95"
              style={{
                background: 'var(--brand-500, #18181b)',
                color: 'var(--brand-ink, #ffffff)',
                cursor: sending || !content.trim() ? 'not-allowed' : 'pointer',
                opacity: sending || !content.trim() ? 0.5 : 1,
                boxShadow: '0 2px 8px rgba(24, 24, 27, 0.18)',
              }}
            >
              {sending ? 'Đang gửi…' : 'Gửi phản ánh'}
            </button>
          </form>
        </div>
      </div>
    </main>
  )
}
