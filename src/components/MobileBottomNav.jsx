import { Bell, House, QrCode, Receipt, User } from '@phosphor-icons/react';
import { Link, NavLink } from 'react-router-dom';
import { useApp } from '../context/useApp';

export default function MobileBottomNav() {
  const { unreadCount } = useApp();

  const itemClass = ({ isActive }) =>
    `flex flex-col items-center gap-1 w-16 py-1 transition group ${
      isActive ? 'text-bca-main' : 'text-slate-500 hover:text-bca-main'
    }`;

  return (
    <nav className="lg:hidden fixed bottom-0 left-0 right-0 bg-white/96 backdrop-blur-xl border-t border-slate-200/80 flex justify-around rounded-t-3xl items-end pb-safe pb-2.5 pt-1.5 px-2 z-50 shadow-[0_-8px_28px_rgba(23,70,111,0.10)]">
      <NavLink to="/dashboard" className={itemClass}>
        {({ isActive }) => (
          <>
            <House
              weight={isActive ? 'fill' : 'regular'}
              className="text-2xl group-hover:scale-110 transition"
            />
            <span className={`text-[10px] ${isActive ? 'font-bold' : 'font-medium'}`}>Beranda</span>
          </>
        )}
      </NavLink>

      <NavLink to="/tagihan" className={itemClass}>
        {({ isActive }) => (
          <>
            <Receipt
              weight={isActive ? 'fill' : 'regular'}
              className="text-2xl group-hover:scale-110 transition"
            />
            <span className={`text-[10px] ${isActive ? 'font-bold' : 'font-medium'}`}>Tagihan</span>
          </>
        )}
      </NavLink>

      <div className="relative -top-3.5">
        <Link
          to="/pay-retribution"
          aria-label="Bayar Retribusi QRIS"
          className="w-16 h-16 app-brand-gradient rounded-full flex items-center justify-center shadow-[0_10px_24px_-4px_rgba(23,104,165,0.38)] border-[5px] border-white active:scale-95 transition transform hover:-translate-y-0.5 group"
        >
          <QrCode weight="bold" className="text-white text-3xl group-hover:scale-110 transition" />
        </Link>
      </div>

      <NavLink to="/notifications" className={itemClass}>
        {({ isActive }) => (
          <>
            <div className="relative">
              <Bell
                weight={isActive ? 'fill' : 'regular'}
                className="text-2xl group-hover:scale-110 transition"
              />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-white" />
              )}
            </div>
            <span className={`text-[10px] ${isActive ? 'font-bold' : 'font-medium'}`}>
              Notifikasi
            </span>
          </>
        )}
      </NavLink>

      <NavLink to="/pengaturan" className={itemClass}>
        {({ isActive }) => (
          <>
            <User
              weight={isActive ? 'fill' : 'regular'}
              className="text-2xl group-hover:scale-110 transition"
            />
            <span className={`text-[10px] ${isActive ? 'font-bold' : 'font-medium'}`}>Akun</span>
          </>
        )}
      </NavLink>
    </nav>
  );
}
