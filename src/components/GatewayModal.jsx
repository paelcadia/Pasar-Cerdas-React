import { CheckCircle, ClockCountdown, Copy, QrCode, XCircle } from '@phosphor-icons/react';
import { useEffect, useState } from 'react';
import { formatRupiah } from '../utils/format';

export default function GatewayModal({
  transaction,
  isOpen,
  onClose,
  onConfirmPaid,
  onCancelPayment,
}) {
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorText, setErrorText] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(900);

  useEffect(() => {
    if (!isOpen || !transaction?.expiresAt) return undefined;
    const updateRemaining = () => {
      const diff = Math.max(
        0,
        Math.floor((new Date(transaction.expiresAt).getTime() - Date.now()) / 1000)
      );
      setSecondsLeft(diff);
    };
    updateRemaining();
    const timer = setInterval(updateRemaining, 1000);
    return () => clearInterval(timer);
  }, [isOpen, transaction?.expiresAt]);

  if (!isOpen || !transaction) return null;

  const total = Number(transaction.amount || 0) + Number(transaction.fee || 0);
  const isQris = String(transaction.method || '').toLowerCase().includes('qris');
  const payCode = transaction.paymentRef || transaction.invoiceId;
  const mins = Math.floor(secondsLeft / 60)
    .toString()
    .padStart(2, '0');
  const secs = (secondsLeft % 60).toString().padStart(2, '0');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(payCode);
    } catch {
      // Abaikan error clipboard pada browser non-HTTPS
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleAction = async (fn) => {
    setBusy(true);
    setErrorText('');
    try {
      const res = await fn(transaction);
      if (res && res.ok === false) {
        setErrorText(res.error || 'Gagal memproses transaksi.');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="bg-white w-full max-w-sm rounded-2xl shadow-[0_24px_64px_-20px_rgba(15,35,55,0.45)] p-6 border border-slate-200/80 space-y-4 animate-modal-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200/80 pb-3">
          <div>
            <p className="text-xs font-bold text-amber-600 uppercase">Menunggu Pembayaran</p>
            <h3 className="text-lg font-extrabold text-slate-800">{transaction.method}</h3>
          </div>
          <div className="flex items-center gap-1 bg-amber-50 text-amber-800 px-2.5 py-1 rounded-full text-xs font-bold">
            <ClockCountdown weight="bold" />
            <span>
              {mins}:{secs}
            </span>
          </div>
        </div>

        <div className="bg-app-canvas rounded-xl p-4 text-center space-y-2 border border-slate-200">
          <p className="text-xs text-slate-500">Total Tagihan</p>
          <p className="text-2xl font-extrabold text-bca-main">{formatRupiah(total)}</p>
          <p className="text-[11px] text-slate-400">{transaction.invoiceId}</p>
        </div>

        {isQris ? (
          <div className="flex flex-col items-center p-4 bg-white border border-dashed border-gray-300 rounded-xl">
            <QrCode weight="duotone" className="text-8xl text-slate-800" />
            <p className="text-xs font-mono text-slate-600 mt-2">{payCode}</p>
            <p className="text-[11px] text-slate-400 mt-1 text-center">
              Pindai kode QRIS Pasar Cerdas lewat e-wallet atau mobile banking.
            </p>
          </div>
        ) : (
          <div className="p-3.5 bg-bca-light/80 border border-blue-100 rounded-xl">
            <p className="text-xs text-slate-500 mb-1">Nomor Virtual Account / Referensi</p>
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono font-extrabold text-base text-slate-800">{payCode}</span>
              <button
                type="button"
                onClick={handleCopy}
                className="text-xs font-bold text-bca-main inline-flex items-center gap-1 hover:underline"
              >
                <Copy weight="bold" />
                {copied ? 'Tersalin' : 'Salin'}
              </button>
            </div>
          </div>
        )}

        {errorText && (
          <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg p-2.5">
            {errorText}
          </p>
        )}

        <div className="space-y-2 pt-1">
          <button
            type="button"
            disabled={busy}
            onClick={() => handleAction(onConfirmPaid)}
            className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm transition flex items-center justify-center gap-2 disabled:opacity-60"
          >
            <CheckCircle weight="bold" className="text-lg" />
            {busy ? 'Memverifikasi...' : 'Konfirmasi Sudah Bayar'}
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => handleAction(onCancelPayment)}
              className="py-2 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 text-xs font-bold transition flex items-center justify-center gap-1 disabled:opacity-60"
            >
              <XCircle weight="bold" /> Batalkan
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={onClose}
              className="py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-slate-700 text-xs font-bold transition"
            >
              Bayar Nanti
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
