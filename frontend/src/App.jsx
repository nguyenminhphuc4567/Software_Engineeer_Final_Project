import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom'
import { AppDataProvider } from './context/AppDataContext'
import NavigateBar from './components/NavigateBar'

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


// PT
import PTBookings from './pages/pt/PT_Bookings'
import PTSchedule from './pages/pt/PT_Schedule'
import PTDashboard from './pages/pt/PT_Dashboard'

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

          <Route element={<MainLayout />}>
            {/* Member */}
            <Route path="/plans" element={<PlansPage />} />
            <Route path="/pts" element={<PTList />} />
            <Route path="/pts/:id" element={<PTDetail />} />
            <Route path="/booking" element={<ThreeStepBooking />} />
            <Route path="/my-bookings" element={<MyBooking />} />
            <Route path="/packs" element={<TrainingPackList />} />
            <Route path="/member-dashboard" element={<MemberDashboard />} />


            {/* PT */}
            <Route path="/pt/dashboard" element={<PTDashboard />} />
            <Route path="/pt/bookings" element={<PTBookings />} />
            <Route path="/pt/schedule" element={<PTSchedule />} />
          </Route>

          <Route path="*" element={<div style={{ color: '#fff', padding: 40 }}>404 - Không tìm thấy trang</div>} />
        </Routes>
      </BrowserRouter>
    </AppDataProvider>
  )
}
