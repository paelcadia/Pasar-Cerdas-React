import { DeviceMobileCamera } from '@phosphor-icons/react';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../context/useApp';

export default function OtpVerificationPage() {
  const navigate = useNavigate();
  const { auth, resendOtp, completeOtp } = useApp();

  const [digits, setDigits] = useState(['', '', '', '', '', '']);
  const [timeRemaining, setTimeRemaining] = useState(60);
  const [isVerifying, setIsVerifying] = useState(false);
  const [statusMessage, setStatusMessage] = useState(null);
  const inputRefs = useRef([]);

  const expectedCode = auth.expectedOtp || '123456';

  useEffect(() => {
    if (timeRemaining <= 0) return undefined;
    const timer = setInterval(() => {
      setTimeRemaining((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [timeRemaining]);

  const handleChange = (index, rawValue) => {
    const clean = rawValue.replace(/\D/g, '');
    if (!clean) {
      const next = [...digits];
      next[index] = '';
      setDigits(next);
      return;
    }

    if (clean.length > 1) {
      const next = [...digits];
      clean
        .slice(0, 6)
        .split('')
        .forEach((char, offset) => {
          if (index + offset < 6) {
            next[index + offset] = char;
          }
        });
      setDigits(next);
      const focusIdx = Math.min(index + clean.length, 5);
      inputRefs.current[focusIdx]?.focus();
      return;
    }

    const next = [...digits];
    next[index] = clean;
    setDigits(next);
    if (index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleResend = () => {
    const newCode = resendOtp();
    setDigits(['', '', '', '', '', '']);
    setTimeRemaining(60);
    setStatusMessage({
      text: `Kode OTP baru telah dibuat: ${newCode}`,
      classes: 'bg-yellow-100 text-yellow-700 border border-yellow-300',
    });
    inputRefs.current[0]?.focus();
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const otpCode = digits.join('');

    if (otpCode.length !== 6) {
      setStatusMessage({
        text: 'Mohon masukkan kode OTP 6 digit lengkap.',
        classes: 'bg-red-100 text-red-700 border border-red-300',
      });
      return;
    }

    if (timeRemaining <= 0) {
      setStatusMessage({
        text: 'Kode OTP kadaluarsa. Silakan kirim ulang kode baru.',
        classes: 'bg-red-100 text-red-700 border border-red-300',
      });
      return;
    }

    setIsVerifying(true);
    setStatusMessage({
      text: 'Sedang memverifikasi kode...',
      classes: 'bg-app-light text-app-blue',
    });

    setTimeout(() => {
      if (otpCode === expectedCode) {
        completeOtp();
        setStatusMessage({
          text: 'Verifikasi Berhasil! Mengalihkan ke Beranda...',
          classes: 'bg-green-100 text-green-700 border border-green-300',
        });
        setTimeout(() => {
          navigate('/dashboard', { replace: true });
        }, 500);
      } else {
        setIsVerifying(false);
        setStatusMessage({
          text: `Verifikasi Gagal. Kode OTP tidak cocok (kode sesi: ${expectedCode}).`,
          classes: 'bg-red-100 text-red-700 border border-red-300',
        });
      }
    }, 500);
  };

  const minutes = Math.floor(timeRemaining / 60)
    .toString()
    .padStart(2, '0');
  const seconds = (timeRemaining % 60).toString().padStart(2, '0');

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#e6eef4] via-[#f5f7fa] to-[#eaf1f5] p-4 relative overflow-hidden">
      <div className="absolute -top-24 -left-24 w-72 h-72 rounded-full bg-[#3B8FC4]/10 blur-3xl pointer-events-none" />
      <div className="w-full max-w-md bg-white/95 backdrop-blur-md rounded-[1.75rem] border border-white/90 shadow-[0_24px_60px_-18px_rgba(23,70,111,0.22)] p-8 sm:p-10 relative z-10">
        <div className="text-center mb-8">
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-bca-light text-bca-main flex items-center justify-center border border-blue-100">
            <DeviceMobileCamera weight="fill" className="text-4xl" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-bca-dark tracking-tight">
            Verifikasi OTP
          </h1>
          <p className="text-slate-500 mt-2 text-sm">
            Masukkan 6 digit kode verifikasi untuk{' '}
            <span className="font-bold text-slate-700">{auth.phone || 'nomor Anda'}</span>.
          </p>
          <button
            type="button"
            onClick={() => setDigits(expectedCode.split(''))}
            className="mt-3 px-3 py-1 rounded-full bg-bca-light text-xs font-bold text-bca-main hover:bg-blue-100 transition"
          >
            Isi OTP Sesi ({expectedCode})
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="flex justify-center space-x-2 sm:space-x-2.5 mb-6">
            {digits.map((digit, idx) => (
              <div key={idx} className="contents">
                {idx === 3 && <div className="w-3 h-0.5 bg-slate-300 rounded self-center" />}
                <input
                  ref={(el) => {
                    inputRefs.current[idx] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={digit}
                  onChange={(e) => handleChange(idx, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(idx, e)}
                  autoFocus={idx === 0}
                  className="otp-input"
                  aria-label={`Digit OTP ${idx + 1}`}
                />
              </div>
            ))}
          </div>

          <div className="text-center text-sm">
            {timeRemaining > 0 ? (
              <p className="text-slate-500 font-medium">
                Kode akan kadaluarsa dalam{' '}
                <span className="font-bold text-bca-main">
                  {minutes}:{seconds}
                </span>
              </p>
            ) : (
              <div>
                <p className="text-slate-500 font-medium">
                  Kode kadaluarsa. Silakan{' '}
                  <span className="font-bold text-red-600">kirim ulang</span>.
                </p>
                <button
                  type="button"
                  onClick={handleResend}
                  className="text-bca-main hover:text-bca-dark font-bold transition mt-3"
                >
                  Kirim Ulang Kode
                </button>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={isVerifying}
            className="w-full app-brand-gradient text-white font-bold py-3.5 rounded-xl hover:opacity-95 active:scale-[0.99] transition duration-200 btn-shadow flex items-center justify-center disabled:opacity-60"
          >
            {isVerifying ? 'Memverifikasi...' : 'Verifikasi'}
          </button>

          {statusMessage && (
            <div className={`text-center p-3 rounded-xl mt-4 text-sm font-medium ${statusMessage.classes}`}>
              {statusMessage.text}
            </div>
          )}

          <div className="text-center">
            <Link to="/" className="text-xs font-semibold text-slate-500 hover:text-bca-main">
              Kembali ke Halaman Login
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
