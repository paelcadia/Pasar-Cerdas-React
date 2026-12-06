import { Eye, EyeSlash } from '@phosphor-icons/react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import logoFullImg from '../assets/img/PASAR CERDAS LOGO FULL.png';
import Modal from '../components/Modal';
import { useApp } from '../context/useApp';

export default function LoginPage() {
  const navigate = useNavigate();
  const { startLogin, registerAccount } = useApp();

  const [mode, setMode] = useState('login'); // login | register
  const [name, setName] = useState('');
  const [namaKios, setNamaKios] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState(null);
  const [infoModal, setInfoModal] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmedPhone = phone.replace(/\D/g, '');

    if (!trimmedPhone || trimmedPhone.length < 10 || !password) {
      setStatusMessage({
        text: 'Mohon isi Nomor Handphone (min. 10 digit) dan Kata Sandi.',
        classes: 'bg-red-100 text-red-700 border border-red-300',
      });
      return;
    }

    if (mode === 'register' && password.length < 6) {
      setStatusMessage({
        text: 'Kata sandi pendaftaran minimal 6 karakter.',
        classes: 'bg-red-100 text-red-700 border border-red-300',
      });
      return;
    }

    setIsSubmitting(true);
    setStatusMessage({
      text: mode === 'register' ? 'Mendaftarkan akun baru...' : 'Sedang memverifikasi data...',
      classes: 'bg-app-light text-app-blue',
    });

    try {
      const res =
        mode === 'register'
          ? await registerAccount({ phone: trimmedPhone, password, name, namaKios })
          : await startLogin(trimmedPhone, password);

      if (!res?.ok) {
        setIsSubmitting(false);
        setStatusMessage({
          text: res?.error || 'Gagal autentikasi ke server Supabase.',
          classes: 'bg-red-100 text-red-700 border border-red-300',
        });
        return;
      }

      setStatusMessage({
        text:
          mode === 'register'
            ? 'Pendaftaran berhasil! Mengalihkan ke Verifikasi OTP...'
            : 'Login Berhasil! Mengalihkan ke Verifikasi OTP...',
        classes: 'bg-green-100 text-green-700 border border-green-300',
      });
      setTimeout(() => {
        navigate('/otp');
      }, 500);
    } catch (err) {
      setIsSubmitting(false);
      setStatusMessage({
        text: err?.message || 'Terjadi kesalahan sistem saat login.',
        classes: 'bg-red-100 text-red-700 border border-red-300',
      });
    }
  };

  const fillDemoAccount = (demoPhone = '000000000000') => {
    setMode('login');
    setPhone(demoPhone);
    setPassword('admin');
    setStatusMessage(null);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#e6eef4] via-[#f5f7fa] to-[#eaf1f5] p-4 relative overflow-hidden">
      <div className="absolute -top-24 -left-24 w-72 h-72 rounded-full bg-[#3B8FC4]/10 blur-3xl pointer-events-none" />
      <div className="absolute -bottom-24 -right-24 w-80 h-80 rounded-full bg-[#17466F]/10 blur-3xl pointer-events-none" />
      <div className="w-full max-w-md bg-white/95 backdrop-blur-md rounded-[1.75rem] border border-white/90 shadow-[0_24px_60px_-18px_rgba(23,70,111,0.22)] p-7 sm:p-9 relative z-10">
        <div className="text-center mb-6">
          <div className="w-24 h-24 mx-auto mb-3 rounded-2xl bg-bca-light/60 p-2 flex items-center justify-center border border-blue-100/80">
            <img
              src={logoFullImg}
              alt="Logo Pasar Cerdas"
              className="w-full h-full object-contain"
            />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-bca-dark tracking-tight">
            {mode === 'login' ? 'Selamat Datang' : 'Daftar Akun'}
          </h1>
          <p className="text-slate-500 mt-1.5 text-sm leading-relaxed">
            {mode === 'login'
              ? 'Masuk untuk mengakses Pasar Cerdas Kabupaten Bandung.'
              : 'Buat akun pedagang baru untuk mengelola lapak dan retribusi.'}
          </p>
        </div>

        <div className="grid grid-cols-2 bg-slate-100/90 p-1 rounded-xl mb-6 border border-slate-200/60">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setStatusMessage(null);
            }}
            className={`py-2 text-sm font-bold rounded-lg transition ${
              mode === 'login'
                ? 'bg-white text-bca-main shadow-sm'
                : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            Masuk
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setStatusMessage(null);
            }}
            className={`py-2 text-sm font-bold rounded-lg transition ${
              mode === 'register'
                ? 'bg-white text-bca-main shadow-sm'
                : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            Daftar Baru
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <>
              <div>
                <label htmlFor="name" className="block text-xs font-bold text-slate-600 mb-1.5">
                  Nama Lengkap Pedagang
                </label>
                <input
                  type="text"
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Contoh: Siti Aminah"
                  className="w-full px-4 py-3 bg-app-canvas/70 focus:bg-white border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-bca-accent/25 focus:border-bca-main outline-none transition"
                  required
                />
              </div>
              <div>
                <label htmlFor="namaKios" className="block text-xs font-bold text-slate-600 mb-1.5">
                  Nama Kios / Lapak
                </label>
                <input
                  type="text"
                  id="namaKios"
                  value={namaKios}
                  onChange={(e) => setNamaKios(e.target.value)}
                  placeholder="Contoh: Toko Berkah Jaya"
                  className="w-full px-4 py-3 bg-app-canvas/70 focus:bg-white border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-[#3B8FC4]/30 focus:border-[#1768A5] outline-none transition"
                />
              </div>
            </>
          )}

          <div>
            <label htmlFor="phone" className="block text-xs font-bold text-slate-600 mb-1.5">
              Nomor Handphone
            </label>
            <input
              type="tel"
              id="phone"
              name="phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Contoh: 0812XXXXXXXX"
              className="w-full px-4 py-3 bg-app-canvas/70 focus:bg-white border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-[#3B8FC4]/30 focus:border-[#1768A5] outline-none transition"
              required
              maxLength={14}
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-xs font-bold text-slate-600 mb-1.5">
              Kata Sandi
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                id="password"
                name="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={
                  mode === 'register' ? 'Minimal 6 karakter' : 'Masukkan kata sandi Anda'
                }
                className="w-full px-4 py-3 bg-app-canvas/70 focus:bg-white border border-slate-200 rounded-xl pr-12 text-sm focus:ring-2 focus:ring-[#3B8FC4]/30 focus:border-[#1768A5] outline-none transition"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label="Tampilkan atau sembunyikan kata sandi"
                className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-slate-400 hover:text-bca-main transition"
              >
                {showPassword ? (
                  <Eye weight="fill" className="text-xl" />
                ) : (
                  <EyeSlash weight="fill" className="text-xl" />
                )}
              </button>
            </div>
          </div>

          {mode === 'login' && (
            <div className="flex items-center justify-between text-xs gap-2 flex-wrap pt-0.5">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => fillDemoAccount('000000000000')}
                  className="px-2.5 py-1 rounded-full bg-bca-light text-bca-main hover:bg-blue-100 font-semibold transition"
                >
                  Demo Pedagang
                </button>
                <button
                  type="button"
                  onClick={() => fillDemoAccount('000000000001')}
                  className="px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-600 hover:bg-indigo-100 font-semibold transition"
                >
                  Demo Admin
                </button>
              </div>
              <button
                type="button"
                onClick={() =>
                  setInfoModal({
                    title: 'Lupa Kata Sandi?',
                    message:
                      'Hubungi petugas pengelola Pasar Induk Soreang untuk reset sandi, atau daftar akun baru menggunakan nomor HP Anda.',
                  })
                }
                className="font-semibold text-bca-main hover:text-bca-dark transition"
              >
                Lupa Kata Sandi?
              </button>
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full app-brand-gradient text-white font-bold py-3.5 rounded-xl hover:opacity-95 active:scale-[0.99] transition duration-200 btn-shadow flex items-center justify-center disabled:opacity-60"
          >
            {isSubmitting ? 'Memproses...' : mode === 'login' ? 'Masuk' : 'Daftar & Verifikasi OTP'}
          </button>

          {statusMessage && (
            <div className={`text-center p-3 rounded-xl mt-3 text-sm font-medium ${statusMessage.classes}`}>
              {statusMessage.text}
            </div>
          )}
        </form>
      </div>

      <Modal
        isOpen={Boolean(infoModal)}
        onClose={() => setInfoModal(null)}
        title={infoModal?.title}
        message={infoModal?.message}
        confirmText="Mengerti"
      />
    </div>
  );
}
