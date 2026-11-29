import { BrowserRouter, Routes, Route, Navigate, Outlet, useLocation } from 'react-router-dom'
import { AppDataProvider } from './context/AppDataContext'
import { AuthProvider, useAuth, homeFor } from './context/AuthContext'
import { MembershipProvider } from './context/MembershipContext'
import NavigateBar from './components/NavigateBar'
import ApiHealthStatus from './components/ApiHealthStatus'
import GymShowcase from './components/GymShowcase'

// auth
import LoginPage from './pages/auth/LoginPage'
import RegisterPage from './pages/auth/RegisterPage'

// member
import PlansPage from './pages/member/PlansPage'
import PTList from './pages/member/PT_List'
import PTDetail from './pages/member/PT_Detail'
import ThreeStepBooking from './pages/member/Three_Step_Booking'
import MyBooking from './pages/member/My_Booking'
import TrainingPackList from './pages/member/Training_Pack_List'
import MemberDashboard from './pages/member/MemberDashboard'
import PurchaseHistory from './pages/member/PurchaseHistory'
import MemberFeedback from './pages/member/MemberFeedback'
import PTFeedback from './pages/PT/PTFeedback'

// PT
import PTBookings from './pages/PT/PT_Bookings'
import PTSchedule from './pages/PT/PT_Schedule'
import PTDashboard from './pages/PT/PT_Dashboard'
// Admin, Staff
import AdminDashboard from './pages/admin/AdminDashboard'
import StaffDashboard from './pages/staff/StaffDashboard'

// Khung nền sáng + căn lề + thanh đầu trang cho trang Admin
function AdminShell({ children }) {
  const { logout: doLogout } = useAuth()
  const logout = () => { doLogout(); window.location.assign('/login') }
  return (
    <div className="min-h-screen bg-slate-50 text-slate-800" style={{ background: '#f8fafc', color: '#1e293b' }}>
      <header className="border-b border-slate-200 bg-white" style={{ background: '#fff', borderBottom: '1px solid #e2e8f0' }}>
        <div style={{ maxWidth: 1440, margin: '0 auto', padding: '12px 32px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontWeight: 800, color: '#0f172a' }}>
            <span style={{ display: 'grid', placeItems: 'center', width: 32, height: 32, borderRadius: 10, background: '#7c3aed', color: '#fff' }}>F</span>
            FitHub Center <span style={{ fontSize: 12, fontWeight: 700, color: '#7c3aed' }}>· ADMIN</span>
          </div>
          <button onClick={logout} style={{ borderRadius: 10, border: '1px solid #e2e8f0', background: '#fff', color: '#334155', padding: '8px 14px', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
            Đăng xuất
          </button>
        </div>
      </header>
      <main style={{ padding: '32px 32px 96px' }}>{children}</main>
    </div>
  )
}

// Layout cho các trang cần đăng nhập: có thanh điều hướng
// Chỉ cho vào khi đã có phiên hợp lệ và đúng role (server vẫn kiểm tra lại mọi API)
function RequireRole({ roles, children }) {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  if (!roles.includes(user.role)) return <Navigate to={homeFor(user.role)} replace />
  return children
}

function MainLayout() {
  const { pathname } = useLocation()
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  return (
    <>
      <NavigateBar />
      <GymShowcase key={pathname} />
      <Outlet />
    </>
  )
}

// Mỗi tài khoản có provider riêng (key theo id) để dữ liệu không lẫn giữa các phiên
function Providers({ children }) {
  const { user } = useAuth()
  return (
    <MembershipProvider key={user?.id ?? 'anon'}>
      <AppDataProvider>{children}</AppDataProvider>
    </MembershipProvider>
  )
}

export default function App() {
  return (
    <AuthProvider>
    <Providers>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Navigate to="/login" />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          {/* Admin & Staff */}
          <Route path="/admin" element={<RequireRole roles={['ADMIN']}><AdminShell><AdminDashboard /></AdminShell></RequireRole>} />
          <Route path="/staff" element={<RequireRole roles={['STAFF']}><StaffDashboard /></RequireRole>} />
          <Route element={<MainLayout />}>
            {/* Member */}
            <Route path="/plans" element={<RequireRole roles={['MEMBER']}><PlansPage /></RequireRole>} />
            <Route path="/pts" element={<RequireRole roles={['MEMBER']}><PTList /></RequireRole>} />
            <Route path="/pts/:id" element={<RequireRole roles={['MEMBER']}><PTDetail /></RequireRole>} />
            <Route path="/booking" element={<RequireRole roles={['MEMBER']}><ThreeStepBooking /></RequireRole>} />
            <Route path="/my-bookings" element={<RequireRole roles={['MEMBER']}><MyBooking /></RequireRole>} />
            <Route path="/packs" element={<RequireRole roles={['MEMBER']}><TrainingPackList /></RequireRole>} />
            <Route path="/member-dashboard" element={<RequireRole roles={['MEMBER']}><MemberDashboard /></RequireRole>} />
            <Route path="/purchase-history" element={<RequireRole roles={['MEMBER']}><PurchaseHistory /></RequireRole>} />
            <Route path="/member-feedback" element={<RequireRole roles={['MEMBER']}><MemberFeedback /></RequireRole>} />

            {/* PT */}
            <Route path="/pt/dashboard" element={<RequireRole roles={['PT']}><PTDashboard /></RequireRole>} />
            <Route path="/pt/bookings" element={<RequireRole roles={['PT']}><PTBookings /></RequireRole>} />
            <Route path="/pt/schedule" element={<RequireRole roles={['PT']}><PTSchedule /></RequireRole>} />
            <Route path="/pt/feedback" element={<RequireRole roles={['PT']}><PTFeedback /></RequireRole>} />
          </Route>

          <Route path="*" element={<div style={{ color: '#fff', padding: 40 }}>404 - Không tìm thấy trang</div>} />
        </Routes>

        {/* Chỉ báo trạng thái API server, hiện ở mọi trang (góc dưới bên trái) */}
        <div style={{ position: 'fixed', right: 16, bottom: 16, zIndex: 90 }}>
          <ApiHealthStatus />
        </div>
      </BrowserRouter>
    </Providers>
    </AuthProvider>
  )
}
