import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom'
import { AppDataProvider } from './context/AppDataContext'
import NavigateBar from './components/NavigateBar'
import LoginPage from './pages/auth/LoginPage'
import RegisterPage from './pages/auth/RegisterPage'
import PlansPage from './pages/member/PlansPage'
import PurchaseHistory from './pages/member/PurchaseHistory'
import PTList from './pages/member/PT_List'
import PTDetail from './pages/member/PT_Detail'
import ThreeStepBooking from './pages/member/Three_Step_Booking'
import MyBooking from './pages/member/My_Booking'
import TrainingPackList from './pages/member/Training_Pack_List'
import MemberDashboard from './pages/member/MemberDashboard'
import PTBookings from './pages/PT/PT_Bookings'
import PTSchedule from './pages/PT/PT_Schedule'
import PTDashboard from './pages/PT/PT_Dashboard'
import StaffDashboard from './pages/staff/StaffDashboard'
import StaffLayout from './layouts/StaffLayout'
import AdminLayout from './layouts/AdminLayout'
import AdminDashboard from './pages/admin/AdminDashboard'

function MainLayout() {
  if (!localStorage.getItem('token')) return <Navigate to="/login" replace />
  const role = localStorage.getItem('role')
  if (role === 'STAFF') return <Navigate to="/staff" replace />
  if (role === 'ADMIN') return <Navigate to="/admin" replace />
  return <><NavigateBar /><Outlet /></>
}
function RoleLayout({ role, children }) {
  if (!localStorage.getItem('token')) return <Navigate to="/login" replace />
  if (localStorage.getItem('role') !== role) return <Navigate to="/login" replace />
  return children
}

export default function App() {
  return <AppDataProvider><BrowserRouter><Routes>
    <Route path="/" element={<Navigate to="/login" replace />} />
    <Route path="/login" element={<LoginPage />} />
    <Route path="/register" element={<RegisterPage />} />
    <Route element={<MainLayout />}>
      <Route path="/plans" element={<PlansPage />} />
      <Route path="/purchase-history" element={<PurchaseHistory />} />
      <Route path="/pts" element={<PTList />} />
      <Route path="/pts/:id" element={<PTDetail />} />
      <Route path="/booking" element={<ThreeStepBooking />} />
      <Route path="/my-bookings" element={<MyBooking />} />
      <Route path="/packs" element={<TrainingPackList />} />
      <Route path="/member-dashboard" element={<MemberDashboard />} />
      <Route path="/pt/dashboard" element={<RoleLayout role="PT"><PTDashboard /></RoleLayout>} />
      <Route path="/pt/bookings" element={<RoleLayout role="PT"><PTBookings /></RoleLayout>} />
      <Route path="/pt/schedule" element={<RoleLayout role="PT"><PTSchedule /></RoleLayout>} />
    </Route>
    <Route path="/staff" element={<RoleLayout role="STAFF"><StaffLayout /></RoleLayout>}>
      <Route index element={<StaffDashboard />} />
    </Route>
    <Route path="/admin" element={<RoleLayout role="ADMIN"><AdminLayout /></RoleLayout>}>
      <Route index element={<AdminDashboard />} />
    </Route>
    <Route path="*" element={<div className="p-10 text-slate-500">404 - Không tìm thấy trang</div>} />
  </Routes></BrowserRouter></AppDataProvider>
}
