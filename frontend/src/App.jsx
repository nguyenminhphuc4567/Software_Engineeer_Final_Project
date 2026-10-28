import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom'
import './App.css'
import NavigateBar from './components/NavigateBar'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import PlansPage from './pages/PlansPage'
import PTList from './pages/PT_List'
import PTDetail from './pages/PT_Detail'
import ThreeStepBooking from './pages/Three_Step_Booking'
import MyBooking from './pages/My_Booking'
import TrainingPackList from './pages/Training_Pack_List'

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
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/login" />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        <Route element={<MainLayout />}>
          <Route path="/plans" element={<PlansPage />} />
          <Route path="/pts" element={<PTList />} />
          <Route path="/pts/:id" element={<PTDetail />} />
          <Route path="/booking" element={<ThreeStepBooking />} />
          <Route path="/my-bookings" element={<MyBooking />} />
          <Route path="/packs" element={<TrainingPackList />} />
        </Route>

        <Route path="*" element={<div style={{ color: '#fff', padding: 40 }}>404 - Không tìm thấy trang</div>} />
      </Routes>
    </BrowserRouter>
  )
}