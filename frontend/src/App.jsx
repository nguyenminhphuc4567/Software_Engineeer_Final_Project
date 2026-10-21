import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import NavigateBar from './pages/NavigateBar' // Kiểm tra đúng đường dẫn file (hoặc './components/NavigateBar' nếu bạn để trong thư mục components)
import LoginPage from './LoginPage' // hoặc './pages/LoginPage' tùy cấu trúc thư mục của bạn
import RegisterPage from './RegisterPage'
import PlansPage from './PlansPage'
import PT_List from './PT_List'
import PT_Detail from './PT_Detail'
import Three_Step_Booking from './Three_Step_Booking'
import My_Booking from './My_Booking'

function App() {
  return (
    <BrowserRouter>
      <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
        {/* Đặt NavigateBar ở đây để luôn hiển thị ở đầu trang */}
        <NavigateBar />

        <main style={{ flex: 1 }}>
          <Routes>
            <Route path="/" element={<Navigate to="/plans" />} />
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
