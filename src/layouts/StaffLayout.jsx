import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAppData } from '../context/AppDataContext'

const links = [
  { to: '/staff', label: 'Trung tâm vận hành', icon: '▦', end: true },
]

export default function StaffLayout() {
  const navigate = useNavigate()
  const { bookings } = useAppData()
  const pending = bookings.filter((b) => b.status === 'PENDING').length
  const logout = () => {
    localStorage.removeItem('token'); localStorage.removeItem('role')
    navigate('/login', { replace: true })
  }
  if (localStorage.getItem('role') !== 'STAFF') {
    return <div className="min-h-screen bg-slate-950 p-8 text-white">Bạn không có quyền truy cập khu vực Staff.</div>
  }
  return <div className="min-h-screen bg-slate-100 text-slate-800 md:flex">
    <aside className="flex w-full flex-col bg-slate-950 text-slate-100 md:sticky md:top-0 md:h-screen md:w-64 md:shrink-0">
      <div className="border-b border-white/10 px-6 py-6">
        <div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-400 text-xl font-black text-slate-950">F</span><div><div className="text-lg font-extrabold">fithub<span className="text-emerald-400">.</span></div><div className="text-[10px] font-bold tracking-[.24em] text-slate-400">STAFF WORKSPACE</div></div></div>
      </div>
      <div className="px-4 pt-6 text-[10px] font-bold tracking-[.2em] text-slate-500">VẬN HÀNH</div>
      <nav className="flex gap-2 overflow-x-auto px-3 py-3 md:flex-col">
        {links.map((link) => <NavLink key={link.to} to={link.to} end={link.end} className={({isActive}) => `flex min-w-max items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition ${isActive ? 'bg-emerald-400 text-slate-950' : 'text-slate-300 hover:bg-white/10 hover:text-white'}`}><span>{link.icon}</span>{link.label}</NavLink>)}
        <div className="mt-2 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-xs text-slate-400">Booking đang chờ <strong className="float-right text-amber-300">{pending}</strong></div>
      </nav>
      <div className="mt-auto hidden border-t border-white/10 p-4 md:block">
        <div className="mb-3 flex items-center gap-3"><div className="grid h-9 w-9 place-items-center rounded-full bg-emerald-400/20 font-bold text-emerald-300">S</div><div className="min-w-0"><div className="truncate text-sm font-semibold">Nhân viên FitHub</div><div className="text-xs text-slate-500">Tài khoản Staff</div></div></div>
        <button onClick={logout} className="w-full rounded-xl border border-white/10 px-4 py-2.5 text-left text-sm text-slate-300 hover:bg-white/10">↪ Đăng xuất</button>
      </div>
    </aside>
    <div className="min-w-0 flex-1">
      <header className="flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4 md:px-8">
        <div><p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">FitHub Center / Staff</p><h1 className="text-lg font-bold text-slate-900">Quản lý vận hành</h1></div>
        <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700">STAFF</span>
      </header>
      <main className="p-4 md:p-8"><Outlet /></main>
    </div>
  </div>
}
