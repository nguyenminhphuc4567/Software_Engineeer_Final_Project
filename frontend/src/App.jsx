import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom'
import { AppDataProvider } from './context/AppDataContext'
import NavigateBar from './components/NavigateBar'
import ApiHealthStatus from './components/ApiHealthStatus'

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

// PT
import PTBookings from './pages/pt/PT_Bookings'
import PTSchedule from './pages/pt/PT_Schedule'
import PTDashboard from './pages/pt/PT_Dashboard'
// Admin, Staff
import AdminDashboard from './pages/admin/AdminDashboard'
import StaffDashboard from './pages/staff/StaffDashboard'

// Khung nền tối đồng bộ + thanh đầu trang cho trang Admin (FitHub Dark & Emerald)
function AdminShell({ children }) {
  const logout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('role')
    localStorage.removeItem('staffId')
    window.location.assign('/login')
  }
  return (
    <div className="min-h-screen bg-[#080d1a] text-slate-100">
      <header className="sticky top-0 z-40 border-b border-slate-800 bg-slate-900/90 backdrop-blur-md">
        <div style={{ maxWidth: 1440, margin: '0 auto', padding: '14px 32px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, fontWeight: 800, color: '#ffffff' }}>
            <span style={{ display: 'grid', placeItems: 'center', width: 34, height: 34, borderRadius: 10, background: '#10b981', color: '#090d16', fontWeight: 900, fontSize: 18 }}>F</span>
            <span style={{ letterSpacing: '-0.02em', fontSize: 18 }}>fithub<span style={{ color: '#10b981' }}>.</span></span>
            <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 8px', borderRadius: 999, background: 'rgba(16, 185, 129, 0.12)', color: '#34d399', border: '1px solid rgba(16, 185, 129, 0.25)' }}>ADMIN WORKSPACE</span>
          </div>
          <button
            onClick={logout}
            style={{ borderRadius: 10, border: '1px solid #334155', background: '#1e293b', color: '#cbd5e1', padding: '8px 16px', fontSize: 13, fontWeight: 600, cursor: 'pointer', transition: '0.2s' }}
          >
            Đăng xuất
          </button>
        </div>
      </header>
      <main style={{ padding: '32px 32px 96px', maxWidth: 1440, margin: '0 auto' }}>{children}</main>
    </div>
  )
}

// Layout cho các trang cần đăng nhập: có thanh điều hướng
function MainLayout() {
  if (!localStorage.getItem('token')) return <Navigate to="/login" replace />
  return (
    <>
      <NavigateBar />
      <Outlet />
    </>
  )
}

export default function App() {
  return (
    <AppDataProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Navigate to="/login" />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          {/* Admin & Staff */}
          <Route path="/admin" element={<AdminShell><AdminDashboard /></AdminShell>} />
          <Route path="/staff" element={<StaffDashboard />} />
          <Route element={<MainLayout />}>
            {/* Member */}
            <Route path="/plans" element={<PlansPage />} />
            <Route path="/pts" element={<PTList />} />
            <Route path="/pts/:id" element={<PTDetail />} />
            <Route path="/booking" element={<ThreeStepBooking />} />
            <Route path="/my-bookings" element={<MyBooking />} />
            <Route path="/packs" element={<TrainingPackList />} />
            <Route path="/member-dashboard" element={<MemberDashboard />} />
            <Route path="/purchase-history" element={<PurchaseHistory />} />

            {/* PT */}
            <Route path="/pt/dashboard" element={<PTDashboard />} />
            <Route path="/pt/bookings" element={<PTBookings />} />
            <Route path="/pt/schedule" element={<PTSchedule />} />
          </Route>

          <Route path="*" element={<div style={{ color: '#fff', padding: 40 }}>404 - Không tìm thấy trang</div>} />
        </Routes>

        {/* Chỉ báo trạng thái API server, hiện ở mọi trang (góc dưới bên trái) */}
        <div style={{ position: 'fixed', right: 16, bottom: 16, zIndex: 90 }}>
          <ApiHealthStatus />
        </div>
      </BrowserRouter>
    </AppDataProvider>
  )
}
