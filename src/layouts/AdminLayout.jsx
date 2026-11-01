import { NavLink, Outlet, useNavigate } from 'react-router-dom'

export default function AdminLayout() {
  const navigate = useNavigate()
  const logout = () => { localStorage.removeItem('token'); localStorage.removeItem('role'); navigate('/login', { replace: true }) }
  if (localStorage.getItem('role') !== 'ADMIN') return <div className="min-h-screen bg-slate-950 p-8 text-white">Bạn không có quyền truy cập khu vực Admin.</div>
  return <div className="min-h-screen bg-slate-100 text-slate-800 md:flex">
    <aside className="flex w-full flex-col bg-[#111827] text-slate-100 md:sticky md:top-0 md:h-screen md:w-64 md:shrink-0">
      <div className="border-b border-white/10 px-6 py-6"><div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-violet-400 text-xl font-black text-slate-950">F</span><div><div className="text-lg font-extrabold">fithub<span className="text-violet-300">.</span></div><div className="text-[10px] font-bold tracking-[.24em] text-slate-400">ADMIN CONSOLE</div></div></div></div>
      <div className="px-4 pt-6 text-[10px] font-bold tracking-[.2em] text-slate-500">QUẢN TRỊ HỆ THỐNG</div>
      <nav className="flex gap-2 overflow-x-auto px-3 py-3 md:flex-col">
        <NavLink to="/admin" end className={({isActive}) => `flex min-w-max items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold ${isActive ? 'bg-violet-400 text-slate-950' : 'text-slate-300 hover:bg-white/10'}`}><span>▦</span>Tổng quan Admin</NavLink>
      </nav>
      <div className="mt-auto hidden border-t border-white/10 p-4 md:block"><div className="mb-3 flex items-center gap-3"><div className="grid h-9 w-9 place-items-center rounded-full bg-violet-400/20 font-bold text-violet-200">A</div><div><div className="text-sm font-semibold">Quản trị viên</div><div className="text-xs text-slate-500">Administrator</div></div></div><button onClick={logout} className="w-full rounded-xl border border-white/10 px-4 py-2.5 text-left text-sm text-slate-300 hover:bg-white/10">↪ Đăng xuất</button></div>
    </aside>
    <div className="min-w-0 flex-1"><header className="flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4 md:px-8"><div><p className="text-xs font-semibold uppercase tracking-wider text-violet-700">FitHub Center / Administration</p><h1 className="text-lg font-bold text-slate-900">Quản trị nhân sự & tiền lương</h1></div><span className="rounded-full bg-violet-50 px-3 py-1.5 text-xs font-bold text-violet-700">ADMIN</span></header><main className="p-4 md:p-8"><Outlet /></main></div>
  </div>
}
