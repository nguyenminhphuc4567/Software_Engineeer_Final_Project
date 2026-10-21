import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import NavigateBar from './pages/NavigateBar' // Hoặc './components/NavigateBar' tùy cấu trúc
import LoginPage from './pages/LoginPage' // Hoặc './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import PlansPage from './pages/PlansPage'
import PT_List from './pages/PT_List'
import PT_Detail from './pages/PT_Detail'
import Three_Step_Booking from './pages/Three_Step_Booking'
import My_Booking from './pages/My_Booking'

function App() {
  return (
    <BrowserRouter>
      <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
        {/* Đặt NavigateBar ở đây để luôn hiển thị ở đầu trang */}
        <NavigateBar />

        <main style={{ flex: 1 }}>
          <Routes>
            <Route path="/" element={<Navigate to="/plans" replace />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/plans" element={<PlansPage />} />
            <Route path="/pts" element={<PT_List />} />
            <Route path="/pts/:id" element={<PT_Detail />} />
            <Route path="/booking" element={<Three_Step_Booking />} />
            <Route path="/my-bookings" element={<My_Booking />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  )
}

export default App