import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { api } from '../services/http'
import { useAuth } from './AuthContext'

const MembershipContext = createContext(null)

export const EMPTY_MEMBERSHIP = {
  planName: '',
  status: 'NONE',
  startDate: '',
  endDate: '',
  remainingSessions: 0,
  totalSessions: 0,
}

// Hình dạng cũ mà các màn hiện có (đặt lịch, thanh điều hướng...) đang dùng
export function toLegacy(m) {
  if (!m) return EMPTY_MEMBERSHIP
  return {
    planName: m.planName,
    status: m.status,
    startDate: m.startDate,
    endDate: m.endDate,
    remainingSessions: m.remainingSessions,
    totalSessions: m.totalSessions,
  }
}

export function MembershipProvider({ children }) {
  const { user } = useAuth()
  const isMember = user?.role === 'MEMBER'
  const [membership, setMembership] = useState(null)
  const [purchases, setPurchases] = useState([])
  const [state, setState] = useState(isMember ? 'loading' : 'idle') // idle | loading | ready | error
  const [error, setError] = useState('')
  const seq = useRef(0)

  const refresh = useCallback(async () => {
    if (!isMember) return
    const my = ++seq.current
    setState((s) => (s === 'ready' ? s : 'loading'))
    try {
      const [m, p] = await Promise.all([api.currentMembership(), api.purchases()])
      if (my !== seq.current) return
      setMembership(m)
      setPurchases(p || [])
      setError('')
      setState('ready')
    } catch (e) {
      if (my !== seq.current) return
      setError(e.message)
      setState('error')
    }
  }, [isMember])

  useEffect(() => {
    refresh()
  }, [refresh])

  // Đăng ký/gia hạn: server tính ngày, số buổi và hóa đơn; client chỉ hiển thị kết quả trả về
  // password: mật khẩu hội viên, chỉ gửi lên server để xác minh, không lưu ở trình duyệt
  const register = useCallback(async (planId, mode, paymentMethod, simulateFailure = false, password) => {
    const res = await api.registerMembership({ planId, mode, paymentMethod, simulateFailure, password })
    seq.current += 1
    setMembership(res.membership)
    setPurchases((list) => [res.purchase, ...list.filter((x) => x.id !== res.purchase.id)])
    setError('')
    setState('ready')
    return res
  }, [])

  const value = useMemo(
    () => ({
      membership,
      purchases,
      state,
      error,
      refresh,
      register,
      loading: state === 'loading',
      legacy: toLegacy(membership),
    }),
    [membership, purchases, state, error, refresh, register],
  )
  return <MembershipContext.Provider value={value}>{children}</MembershipContext.Provider>
}

export function useMembership() {
  const ctx = useContext(MembershipContext)
  if (!ctx) throw new Error('useMembership phải nằm trong <MembershipProvider>')
  return ctx
}
