import { ClockCounterClockwise, House, Receipt, ShieldCheck } from '@phosphor-icons/react';
import { Link, NavLink } from 'react-router-dom';
import logoImg from '../assets/img/PASAR CERDAS LOGO.png';
import pfpImg from '../assets/img/PFP HAMSTER.jpg';
import { useApp } from '../context/useApp';

export default function DesktopHeader() {
  const { user } = useApp();

  const navLinkClass = ({ isActive }) =>
    isActive
      ? 'text-bca-main font-bold bg-bca-light px-4 py-2 rounded-xl transition flex items-center gap-2 shadow-2xs'
      : 'text-slate-500 font-semibold hover:text-bca-main hover:bg-slate-100/70 px-4 py-2 rounded-xl transition flex items-center gap-2';

  return (
    <header className="hidden lg:block bg-white/95 backdrop-blur-md sticky top-0 z-50 border-b border-slate-200/80 shadow-[0_4px_18px_-14px_rgba(23,70,111,0.35)]">
      <div className="max-w-6xl mx-auto px-8">
        <div className="flex justify-between items-center h-20">
          <Link to="/dashboard" className="flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-xl bg-[#EAF3F8] p-1.5 flex items-center justify-center border border-blue-100 group-hover:scale-105 transition">
              <img src={logoImg} alt="Logo Pasar Cerdas" className="w-full h-full object-contain" />
            </div>
            <div>
              <span className="text-slate-900 font-extrabold text-lg tracking-tight block leading-none">
                Pasar Cerdas
              </span>
              <span className="text-[11px] font-semibold text-slate-400 tracking-wide">
                Kabupaten Bandung
              </span>
            </div>
          </Link>

          <nav className="flex gap-1.5">
            <NavLink to="/dashboard" className={navLinkClass}>
              {({ isActive }) => (
                <>
                  <House weight={isActive ? 'fill' : 'regular'} /> Beranda
                </>
              )}
            </NavLink>
            <NavLink to="/tagihan" className={navLinkClass}>
              {({ isActive }) => (
                <>
                  <Receipt weight={isActive ? 'fill' : 'regular'} /> Tagihan
                </>
              )}
            </NavLink>
            <NavLink to="/history" className={navLinkClass}>
              {({ isActive }) => (
                <>
                  <ClockCounterClockwise weight={isActive ? 'fill' : 'regular'} /> Riwayat
                </>
              )}
            </NavLink>
            {user.role === 'admin' && (
              <NavLink to="/admin" className={navLinkClass}>
                {({ isActive }) => (
                  <>
                    <ShieldCheck weight={isActive ? 'fill' : 'regular'} /> Admin
                  </>
                )}
              </NavLink>
            )}
          </nav>

          <Link
            to="/pengaturan"
            className="flex items-center gap-3.5 pl-6 border-l border-slate-200/80 hover:opacity-90 transition group"
          >
            <div className="text-right">
              <p className="text-slate-400 text-[11px] font-semibold uppercase tracking-wider">
                {user.role === 'admin' ? 'Pengelola Pasar' : 'Pedagang'}
              </p>
              <p className="text-slate-800 font-bold text-sm group-hover:text-bca-main transition">
                {user.name}
              </p>
            </div>
            <div className="w-11 h-11 rounded-full overflow-hidden shadow-sm ring-2 ring-[#EAF3F8] border border-slate-200">
              <img
                src={user.avatarUrl || pfpImg}
                alt="Profile User"
                className="w-full h-full object-cover"
              />
            </div>
          </Link>
        </div>
      </div>
    </header>
  );
}
