import {
  ArrowRight,
  Bell,
  BookOpen,
  CalendarCheck,
  CaretRight,
  CheckCircle,
  ClockCounterClockwise,
  Eye,
  EyeSlash,
  Gear,
  LockKey,
  Megaphone,
  Plus,
  Receipt,
  ShieldCheck,
  Storefront,
  Wallet,
  WarningCircle,
} from '@phosphor-icons/react';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import pfpImg from '../assets/img/PFP HAMSTER.jpg';
import DesktopHeader from '../components/DesktopHeader';
import GatewayModal from '../components/GatewayModal';
import MobileBottomNav from '../components/MobileBottomNav';
import Modal from '../components/Modal';
import { useApp } from '../context/useApp';
import { formatRupiah } from '../utils/format';

export default function MainDashboardPage() {
  const navigate = useNavigate();
  const {
    user,
    isSaldoHidden,
    toggleSaldoVisibility,
    activeBills,
    transactions,
    announcements,
    banners,
    unreadCount,
    topUpSaldo,
    confirmPendingTransaction,
    cancelPendingTransaction,
  } = useApp();

  const [currentSlide, setCurrentSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const touchStartX = useRef(0);

  const [topUpOpen, setTopUpOpen] = useState(false);
  const [topUpAmount, setTopUpAmount] = useState('50000');
  const [topUpMethod, setTopUpMethod] = useState('Transfer Bank');
  const [topUpPin, setTopUpPin] = useState('');
  const [topUpError, setTopUpError] = useState('');
  const [gatewayTrx, setGatewayTrx] = useState(null);
  const [selectedAnnouncement, setSelectedAnnouncement] = useState(null);

  useEffect(() => {
    if (isPaused || banners.length === 0) return undefined;
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % banners.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [isPaused, banners.length]);

  const handleTouchStart = (e) => {
    touchStartX.current = e.changedTouches[0].screenX;
    setIsPaused(true);
  };

  const handleTouchEnd = (e) => {
    const touchEndX = e.changedTouches[0].screenX;
    const diff = touchStartX.current - touchEndX;
    if (Math.abs(diff) > 50 && banners.length > 0) {
      if (diff > 0) {
        setCurrentSlide((prev) => (prev + 1) % banners.length);
      } else {
        setCurrentSlide((prev) => (prev - 1 + banners.length) % banners.length);
      }
    }
    setIsPaused(false);
  };

  const handleConfirmTopUp = async () => {
    const nominal = Number(topUpAmount);
    if (nominal <= 0) {
      setTopUpError('Nominal harus lebih dari 0.');
      return;
    }
    if (!/^\d{6}$/.test(topUpPin)) {
      setTopUpError('Masukkan 6 digit PIN transaksi.');
      return;
    }
    setTopUpError('');
    const res = await topUpSaldo(nominal, topUpMethod, topUpPin, false);
    if (!res?.ok) {
      setTopUpError(res?.error || 'Gagal memproses top up.');
      return;
    }
    setTopUpOpen(false);
    setTopUpPin('');
    if (res.transaction?.status === 'pending') {
      setGatewayTrx(res.transaction);
    }
  };

  const urgentBill = activeBills[0];
  const recentTransactions = transactions.slice(0, 3);
  const hour = new Date().getHours();
  const greeting =
    hour < 11
      ? 'Selamat Pagi,'
      : hour < 15
        ? 'Selamat Siang,'
        : hour < 18
          ? 'Selamat Sore,'
          : 'Selamat Malam,';

  const announcementToneStyle = (tone) => {
    if (tone === 'orange') {
      return {
        box: 'bg-orange-50 text-orange-600 group-hover:bg-orange-600 group-hover:text-white',
        caret: 'group-hover:text-orange-500',
        Icon: WarningCircle,
      };
    }
    if (tone === 'green') {
      return {
        box: 'bg-green-50 text-green-600 group-hover:bg-green-600 group-hover:text-white',
        caret: 'group-hover:text-green-500',
        Icon: CalendarCheck,
      };
    }
    return {
      box: 'bg-blue-50 text-blue-600 group-hover:bg-blue-600 group-hover:text-white',
      caret: 'group-hover:text-blue-500',
      Icon: Megaphone,
    };
  };

  return (
    <div className="bg-[#F5F7FA] text-slate-900 min-h-screen pb-24 lg:pb-12">
      {/* Header Mobile */}
      <div className="lg:hidden app-brand-gradient pt-8 pb-20 px-5 header-curve shadow-[0_12px_32px_-12px_rgba(23,70,111,0.38)] relative overflow-hidden">
        <div className="absolute top-[-25px] right-[-25px] w-40 h-40 bg-white/10 rounded-full pointer-events-none" />
        <div className="absolute top-[55px] left-[-45px] w-28 h-28 bg-white/10 rounded-full pointer-events-none" />

        <div className="flex justify-between items-center relative z-10">
          <Link to="/pengaturan" className="flex items-center gap-3.5 group">
            <div className="relative group-hover:scale-105 transition">
              <div className="w-12 h-12 bg-white/20 backdrop-blur-sm rounded-full overflow-hidden border-2 border-white/40 shadow-sm">
                <img
                  src={user.avatarUrl || pfpImg}
                  alt="Profile User"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-emerald-400 border-2 border-[#004B8D] rounded-full" />
            </div>
            <div>
              <p className="text-blue-100/90 text-xs font-medium tracking-wide">{greeting}</p>
              <h1 className="text-white text-lg font-extrabold tracking-tight">{user.name}</h1>
            </div>
          </Link>

          <Link
            to="/notifications"
            aria-label="Notifikasi"
            className="w-10 h-10 bg-white/15 border border-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm hover:bg-white/25 active:scale-95 transition relative"
          >
            <Bell className="text-white text-xl" />
            {unreadCount > 0 && (
              <span className="absolute top-2 right-2.5 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-[#17466F] animate-pulse" />
            )}
          </Link>
        </div>
      </div>

      {/* Header Desktop */}
      <DesktopHeader />

      {/* Konten Utama */}
      <main className="max-w-6xl mx-auto px-5 lg:px-8 py-6 relative z-20">
        {/* Saldo & Tagihan */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-7 -mt-14 lg:mt-0">
          {/* Saldo Card */}
          <div className="app-surface-card p-5 lg:p-6 rounded-3xl relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-1 app-brand-gradient" />
            <div className="flex justify-between items-start mb-1">
              <div className="flex items-center gap-2 text-slate-500">
                <span className="text-xs font-bold uppercase tracking-wider">Saldo Retribusi</span>
                <button
                  type="button"
                  onClick={toggleSaldoVisibility}
                  aria-label="Tampilkan atau sembunyikan saldo"
                  className="hover:text-[#1768A5] transition outline-none p-1 -m-1 rounded-lg"
                >
                  {isSaldoHidden ? (
                    <EyeSlash weight="fill" className="text-lg" />
                  ) : (
                    <Eye weight="fill" className="text-lg" />
                  )}
                </button>
              </div>
              <div className="w-10 h-10 bg-[#EAF3F8] rounded-xl flex items-center justify-center text-[#1768A5]">
                <Wallet weight="fill" className="text-xl" />
              </div>
            </div>

            <h2 className="text-2xl lg:text-3xl font-extrabold text-slate-900 tracking-tight mb-5">
              {isSaldoHidden ? 'Rp •••••••' : formatRupiah(user.saldo)}
            </h2>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => {
                  setTopUpError('');
                  setTopUpPin('');
                  setTopUpOpen(true);
                }}
                className="flex-1 app-brand-gradient hover:opacity-95 text-white py-2.5 rounded-xl text-sm font-bold transition active:scale-95 flex items-center justify-center gap-2 shadow-sm shadow-blue-600/25"
              >
                <Plus weight="bold" /> Isi Saldo
              </button>
              <Link
                to="/history"
                className="flex-1 bg-app-canvas border border-slate-200 text-slate-700 hover:bg-slate-100 py-2.5 rounded-xl text-sm font-bold transition active:scale-95 flex items-center justify-center gap-2"
              >
                <ClockCounterClockwise weight="bold" /> Riwayat
              </Link>
            </div>
          </div>

          {/* Tagihan Card */}
          <div className="app-surface-card p-5 lg:p-6 rounded-3xl flex flex-col justify-between">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-slate-900 font-extrabold text-lg tracking-tight">
                Tagihan Retribusi
              </h3>
              <Link to="/tagihan" className="text-[#1768A5] text-xs font-bold hover:underline">
                Lihat Semua
              </Link>
            </div>

            {urgentBill ? (
              <div
                onClick={() => navigate(`/pay-retribution?billId=${urgentBill.id}`)}
                className="bg-gradient-to-r from-red-50/90 to-orange-50/40 border border-red-200/70 rounded-2xl p-4 flex items-center gap-4 hover:border-red-300 transition cursor-pointer group"
              >
                <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center text-red-500 shadow-xs group-hover:scale-105 transition">
                  <Receipt weight="fill" className="text-2xl" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-slate-900 text-sm sm:text-base font-bold truncate">
                    {urgentBill.title} ({urgentBill.period})
                  </p>
                  <p className="text-red-600 text-xs font-semibold mt-0.5">{urgentBill.dueLabel}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-slate-900 font-extrabold text-base sm:text-lg">
                    {formatRupiah(urgentBill.amount)}
                  </p>
                  <Link
                    to={`/pay-retribution?billId=${urgentBill.id}`}
                    onClick={(e) => e.stopPropagation()}
                    className="mt-1 inline-block text-xs bg-red-600 hover:bg-red-700 text-white px-4 py-1.5 rounded-lg font-bold shadow-sm shadow-red-600/20 transition"
                  >
                    Bayar
                  </Link>
                </div>
              </div>
            ) : (
              <div className="bg-emerald-50/70 border border-emerald-200/70 rounded-2xl p-4 flex items-center gap-4">
                <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center text-emerald-600 shadow-xs">
                  <CheckCircle weight="fill" className="text-2xl" />
                </div>
                <div>
                  <p className="text-slate-900 text-base font-bold">Semua Tagihan Lunas</p>
                  <p className="text-emerald-700 text-xs font-medium mt-0.5">
                    Tidak ada tunggakan retribusi aktif saat ini.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Layanan Pasar */}
        <div className="mt-8">
          <h3 className="text-slate-800 font-bold text-lg mb-4 px-1">Layanan Pasar</h3>
          <div className="grid grid-cols-4 md:grid-cols-6 gap-3 lg:gap-4">
            <Link
              to="/pay-retribution"
              className="group flex flex-col items-center gap-1.5 p-3 bg-white rounded-2xl border border-slate-200/80 shadow-[0_4px_14px_-10px_rgba(31,61,88,0.32)] hover:shadow-md hover:border-blue-200 transition"
            >
              <div className="w-10 h-10 lg:w-14 lg:h-14 bg-blue-50 rounded-xl flex items-center justify-center text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition duration-300">
                <Receipt weight="fill" className="text-xl lg:text-3xl" />
              </div>
              <span className="text-[10px] lg:text-sm text-slate-600 font-bold group-hover:text-blue-600 text-center">
                Bayar Retribusi
              </span>
            </Link>

            <Link
              to="/history"
              className="group flex flex-col items-center gap-1.5 p-3 bg-white rounded-2xl border border-slate-200/80 shadow-[0_4px_14px_-10px_rgba(31,61,88,0.32)] hover:shadow-md hover:border-orange-200 transition"
            >
              <div className="w-10 h-10 lg:w-14 lg:h-14 bg-orange-50 rounded-xl flex items-center justify-center text-orange-600 group-hover:bg-orange-500 group-hover:text-white transition duration-300">
                <ClockCounterClockwise weight="fill" className="text-xl lg:text-3xl" />
              </div>
              <span className="text-[10px] lg:text-sm text-slate-600 font-bold group-hover:text-orange-600 text-center">
                Riwayat Transaksi
              </span>
            </Link>

            <Link
              to="/kiosku"
              className="group flex flex-col items-center gap-1.5 p-3 bg-white rounded-2xl border border-slate-200/80 shadow-[0_4px_14px_-10px_rgba(31,61,88,0.32)] hover:shadow-md hover:border-purple-200 transition"
            >
              <div className="w-10 h-10 lg:w-14 lg:h-14 bg-purple-50 rounded-xl flex items-center justify-center text-purple-600 group-hover:bg-purple-600 group-hover:text-white transition duration-300">
                <Storefront weight="fill" className="text-xl lg:text-3xl" />
              </div>
              <span className="text-[10px] lg:text-sm text-slate-600 font-bold group-hover:text-purple-600 text-center">
                KiosKu
              </span>
            </Link>

            <Link
              to="/guide"
              className="group flex flex-col items-center gap-1.5 p-3 bg-white rounded-2xl border border-slate-200/80 shadow-[0_4px_14px_-10px_rgba(31,61,88,0.32)] hover:shadow-md hover:border-green-200 transition"
            >
              <div className="w-10 h-10 lg:w-14 lg:h-14 bg-green-50 rounded-xl flex items-center justify-center text-green-600 group-hover:bg-green-600 group-hover:text-white transition duration-300">
                <BookOpen weight="fill" className="text-xl lg:text-3xl" />
              </div>
              <span className="text-[10px] lg:text-sm text-slate-600 font-bold group-hover:text-green-600 text-center">
                Panduan
              </span>
            </Link>

            <Link
              to="/pengaturan"
              className="group flex flex-col items-center gap-1.5 p-3 bg-white rounded-2xl border border-slate-200/80 shadow-[0_4px_14px_-10px_rgba(31,61,88,0.32)] hover:shadow-md hover:border-pink-200 transition"
            >
              <div className="w-10 h-10 lg:w-14 lg:h-14 bg-pink-50 rounded-xl flex items-center justify-center text-pink-600 group-hover:bg-pink-600 group-hover:text-white transition duration-300">
                <Gear weight="fill" className="text-xl lg:text-3xl" />
              </div>
              <span className="text-[10px] lg:text-sm text-slate-600 font-bold group-hover:text-pink-600 text-center">
                Pengaturan
              </span>
            </Link>

            {user.role === 'admin' && (
              <Link
                to="/admin"
                className="group flex flex-col items-center gap-1.5 p-3 bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-md hover:border-indigo-200 transition"
              >
                <div className="w-10 h-10 lg:w-14 lg:h-14 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white transition duration-300">
                  <ShieldCheck weight="fill" className="text-xl lg:text-3xl" />
                </div>
                <span className="text-[10px] lg:text-sm text-slate-600 font-bold group-hover:text-indigo-600 text-center">
                  Panel Admin
                </span>
              </Link>
            )}
          </div>
        </div>

        {/* Informasi Terkini (Carousel) */}
        <div className="mt-8">
          <h3 className="text-slate-800 font-bold text-lg mb-4 px-1">Informasi Terkini</h3>

          <div
            className="relative overflow-hidden rounded-2xl bg-white shadow-[0_12px_32px_-18px_rgba(31,61,88,0.22)] border border-slate-200/80 p-4 lg:p-0"
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            <div
              className="flex transition-transform duration-500 ease-in-out w-full"
              style={{ transform: `translateX(-${currentSlide * 100}%)` }}
            >
              {banners.map((banner) => (
                <div key={banner.id} className="shrink-0 w-full p-1 lg:p-0">
                  <div
                    onClick={() => navigate(banner.to)}
                    className={`h-40 lg:h-48 bg-gradient-to-r ${banner.gradient} rounded-xl p-5 lg:p-6 flex flex-col justify-between text-white shadow-md relative overflow-hidden cursor-pointer hover:shadow-[0_16px_40px_-24px_rgba(31,61,88,0.28)] transition group`}
                  >
                    <div className="absolute -right-4 -bottom-4 w-24 h-24 lg:w-32 lg:h-32 bg-white/10 rounded-full group-hover:scale-125 transition duration-500" />
                    <div className="relative z-10">
                      <span className="bg-white/20 px-2.5 py-1 rounded-md text-[10px] lg:text-xs font-semibold uppercase tracking-wide">
                        {banner.tag}
                      </span>
                      <h3 className="text-lg lg:text-2xl font-bold mt-2 leading-tight whitespace-pre-line">
                        {banner.title}
                      </h3>
                    </div>
                    <div className="relative z-10 flex items-center text-xs lg:text-sm font-bold gap-2 group-hover:translate-x-2 transition">
                      {banner.cta} <ArrowRight weight="bold" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-center gap-2 mt-4">
            {banners.map((banner, idx) => (
              <button
                key={banner.id}
                type="button"
                aria-label={`Slide ${idx + 1}`}
                onClick={() => setCurrentSlide(idx)}
                className={`h-2 rounded-full transition-all duration-300 ${
                  idx === currentSlide ? 'w-6 bg-[#1768A5]' : 'w-2 bg-slate-300 hover:bg-slate-400'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Pengumuman & Riwayat Transaksi */}
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
          {/* Pengumuman */}
          <div>
            <div className="flex justify-between items-center mb-4 px-1">
              <h3 className="text-slate-800 font-bold text-lg">Pengumuman</h3>
              <Link
                to="/notifications"
                className="text-blue-600 text-xs font-bold hover:underline"
              >
                Lihat Semua
              </Link>
            </div>
            <div className="app-surface-card rounded-2xl overflow-hidden p-1.5">
              {announcements.map((item) => {
                const { box, caret, Icon } = announcementToneStyle(item.tone);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedAnnouncement(item)}
                    className="w-full text-left flex items-center gap-3 p-3 hover:bg-app-canvas rounded-xl transition group"
                  >
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition ${box}`}
                    >
                      <Icon weight="fill" className="text-xl" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="text-sm font-bold text-slate-800 truncate">{item.title}</h4>
                      <p className="text-xs text-slate-500 mt-0.5">{item.subtitle}</p>
                    </div>
                    <CaretRight weight="bold" className={`text-slate-300 ${caret}`} />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Riwayat Transaksi */}
          <div>
            <div className="flex justify-between items-center mb-4 px-1">
              <h3 className="text-slate-800 font-bold text-lg">Riwayat Transaksi</h3>
              <Link to="/history" className="text-blue-600 text-xs font-bold hover:underline">
                Lihat Semua
              </Link>
            </div>
            <div className="app-surface-card rounded-2xl overflow-hidden divide-y divide-slate-100/80">
              {recentTransactions.map((trx) => {
                const isIncome = trx.direction === 'income';
                return (
                  <Link
                    key={trx.id}
                    to={`/history/${trx.id}`}
                    className="p-4 flex items-center justify-between hover:bg-app-canvas transition cursor-pointer group"
                  >
                    <div className="flex items-center gap-4">
                      <div
                        className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 group-hover:scale-110 transition ${
                          isIncome ? 'bg-blue-50 text-blue-600' : 'bg-green-50 text-green-600'
                        }`}
                      >
                        {isIncome ? (
                          <Plus weight="fill" className="text-xl" />
                        ) : (
                          <CheckCircle weight="fill" className="text-xl" />
                        )}
                      </div>
                      <div>
                        <p className="text-sm font-bold text-slate-800">{trx.type}</p>
                        <p className="text-xs text-slate-400">{trx.dateFull}</p>
                      </div>
                    </div>
                    <span
                      className={`text-sm font-bold ${
                        isIncome ? 'text-green-600' : 'text-slate-800'
                      }`}
                    >
                      {isIncome ? '+' : '-'}
                      {formatRupiah(trx.amount)}
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </main>

      <MobileBottomNav />

      {/* Modal Isi Saldo */}
      <Modal
        isOpen={topUpOpen}
        onClose={() => setTopUpOpen(false)}
        title="Isi Saldo Retribusi"
        confirmText="Isi Saldo Sekarang"
        cancelText="Batal"
        onConfirm={handleConfirmTopUp}
        confirmVariant="success"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Pilih Nominal Cepat
            </label>
            <div className="grid grid-cols-3 gap-2">
              {['25000', '50000', '100000'].map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setTopUpAmount(val)}
                  className={`py-2 rounded-lg text-xs font-bold border transition ${
                    topUpAmount === val
                      ? 'bg-bca-light border-bca-main text-bca-main'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-app-canvas'
                  }`}
                >
                  {formatRupiah(Number(val))}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="topUpNominal" className="block text-xs font-semibold text-slate-600 mb-1">
              Nominal Lainnya (Rp)
            </label>
            <input
              id="topUpNominal"
              type="number"
              min={5000}
              step={1000}
              value={topUpAmount}
              onChange={(e) => setTopUpAmount(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-bca-main outline-none"
            />
          </div>

          <div>
            <label htmlFor="topUpMethod" className="block text-xs font-semibold text-slate-600 mb-1">
              Metode Isi Saldo
            </label>
            <select
              id="topUpMethod"
              value={topUpMethod}
              onChange={(e) => setTopUpMethod(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-bca-main outline-none"
            >
              <option value="Transfer Bank">Transfer Bank</option>
              <option value="QRIS">QRIS</option>
              <option value="Virtual Account BJB">Virtual Account BJB</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="topUpPin"
              className="text-xs font-semibold text-slate-600 mb-1 flex items-center gap-1"
            >
              <LockKey weight="bold" /> PIN Transaksi (6 digit)
            </label>
            <input
              id="topUpPin"
              type="password"
              inputMode="numeric"
              maxLength={6}
              value={topUpPin}
              onChange={(e) => setTopUpPin(e.target.value.replace(/\D/g, ''))}
              placeholder="Default demo: 123456"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-bca-main outline-none"
            />
          </div>

          {topUpError && (
            <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg p-2">
              {topUpError}
            </p>
          )}
        </div>
      </Modal>

      <GatewayModal
        transaction={gatewayTrx}
        isOpen={Boolean(gatewayTrx)}
        onClose={() => setGatewayTrx(null)}
        onConfirmPaid={async (trx) => {
          const res = await confirmPendingTransaction(trx);
          if (res?.ok) setGatewayTrx(null);
          return res;
        }}
        onCancelPayment={async (trx) => {
          const res = await cancelPendingTransaction(trx);
          if (res?.ok) setGatewayTrx(null);
          return res;
        }}
      />

      {/* Modal Detail Pengumuman */}
      <Modal
        isOpen={Boolean(selectedAnnouncement)}
        onClose={() => setSelectedAnnouncement(null)}
        title={selectedAnnouncement?.title}
        message={selectedAnnouncement?.detail}
        confirmText="Tutup"
      />
    </div>
  );
}
