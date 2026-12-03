import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { api, ApiError, session, setUnauthorizedHandler } from '../services/http'
import { setIdentity } from './identity'

const AuthContext = createContext(null)

// Tài khoản STAFF dùng staffId để tra bảng staffAccounts (dữ liệu demo của màn Staff)
const STAFF_KEY = 'staffId'
function syncStaffId(user) {
  try {
    if (user?.role === 'STAFF') {
      const saved = JSON.parse(localStorage.getItem('fithub_data_v1') || 'null')
      const acc = (saved?.staffAccounts || []).find(
        (x) => x.email?.toLowerCase() === user.email?.toLowerCase(),
      )
      localStorage.setItem(STAFF_KEY, acc?.id || 'staff_1')
    } else localStorage.removeItem(STAFF_KEY)
  } catch {
    /* bỏ qua */
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const u = session.getToken() ? session.getUser() : null
    setIdentity(u)
    return u
  })
  // Có token thì phải xác minh với server trước khi hiện giao diện (tránh nháy danh tính sai)
  const [ready, setReady] = useState(() => !session.getToken())
  const mounted = useRef(true)

  const clearLocal = useCallback(() => {
    session.clear()
    setIdentity(null)
    setUser(null)
  }, [])

  useEffect(() => {
    mounted.current = true
    setUnauthorizedHandler(() => {
      clearLocal()
    })
    return () => {
      mounted.current = false
      setUnauthorizedHandler(null)
    }
  }, [clearLocal])

  useEffect(() => {
    if (!session.getToken()) return undefined
    let cancelled = false
    api
      .me()
      .then((u) => {
        if (cancelled) return
        session.setUser(u)
        setIdentity(u)
        syncStaffId(u)
        setUser(u)
      })
      .catch((e) => {
        if (cancelled) return
        // 401 đã được xử lý (xóa phiên). Lỗi mạng: nếu có bản lưu thì dùng tạm, không thì coi như chưa đăng nhập
        if (!(e instanceof ApiError) || e.status !== 401) {
          if (!session.getUser()) clearLocal()
        }
      })
      .finally(() => {
        if (!cancelled) setReady(true)
      })
    return () => {
      cancelled = true
    }
  }, [clearLocal])

  const login = useCallback(async (identifier, password) => {
    const res = await api.login({ identifier, password })
    session.save(res)
    setIdentity(res.user)
    syncStaffId(res.user)
    setUser(res.user)
    return res.user
  }, [])

  const register = useCallback((payload) => api.register(payload), [])

  const logout = useCallback(() => {
    clearLocal()
  }, [clearLocal])

  const value = useMemo(
    () => ({ user, ready, login, register, logout }),
    [user, ready, login, register, logout],
  )

  if (!ready) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'grid',
          placeItems: 'center',
          color: '#94a3b8',
          fontSize: 14,
        }}
      >
        Đang kiểm tra phiên đăng nhập…
      </div>
    )
  }
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth phải nằm trong <AuthProvider>')
  return ctx
}

export const homeFor = (role) =>
  role === 'PT'
    ? '/pt/dashboard'
    : role === 'STAFF'
      ? '/staff'
      : role === 'ADMIN'
        ? '/admin'
        : '/member-dashboard'
