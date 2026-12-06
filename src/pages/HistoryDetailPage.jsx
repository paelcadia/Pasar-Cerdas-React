import {
  ArrowLeft,
  Check,
  ClockCountdown,
  Copy,
  DownloadSimple,
  QrCode,
  WarningCircle,
  X,
} from '@phosphor-icons/react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import GatewayModal from '../components/GatewayModal';
import Modal from '../components/Modal';
import { useApp } from '../context/useApp';
import { formatRupiah } from '../utils/format';

export default function HistoryDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { transactions, confirmPendingTransaction, cancelPendingTransaction } = useApp();

  const data = transactions.find((t) => t.id === id) || null;
  const [copied, setCopied] = useState(false);
  const [gatewayOpen, setGatewayOpen] = useState(false);
  const [modalState, setModalState] = useState(null);

  if (!data) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-app-canvas">
        <div className="bg-white p-6 rounded-2xl shadow text-center max-w-sm w-full space-y-3">
          <p className="font-bold text-slate-800">Data transaksi tidak ditemukan</p>
          <p className="text-xs text-slate-500">ID transaksi "{id}" tidak ada dalam riwayat Anda.</p>
          <Link
            to="/history"
            className="inline-block text-bca-main font-semibold text-sm hover:underline"
          >
            Kembali ke Riwayat
          </Link>
        </div>
      </div>
    );
  }

  const total = data.amount + data.fee;
  const isFailed = data.status === 'failed';
  const isPending = data.status === 'pending';

  const handleCopyId = async () => {
    try {
      await navigator.clipboard.writeText(data.invoiceId);
    } catch {
      // Abaikan jika clipboard dibatasi browser
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSaveReceipt = () => {
    setModalState({
      title: 'Simpan Bukti Transaksi',
      message: `Struk transaksi ${data.invoiceId} siap disimpan atau dicetak.`,
      confirmText: 'Cetak / Simpan PDF',
      onConfirm: () => {
        setModalState(null);
        window.print();
      },
    });
  };

  const handleReportIssue = () => {
    setModalState({
      title: 'Laporkan Masalah',
      message: `Laporan kendala untuk transaksi ${data.invoiceId} dapat dikirimkan ke CS Pasar Cerdas (WhatsApp / Pusat Bantuan). Ingin membuka Pusat Bantuan sekarang?`,
      confirmText: 'Buka Pusat Bantuan',
      onConfirm: () => {
        setModalState(null);
        navigate('/guide');
      },
    });
  };

  return (
    <div className="bg-app-canvas min-h-screen">
      <div
        className={`header-curve-lg pt-8 pb-28 px-6 shadow-[0_16px_40px_-24px_rgba(31,61,88,0.28)] relative overflow-hidden text-center text-white ${
          isFailed ? 'bg-red-600' : isPending ? 'bg-amber-500' : 'bg-[#1768A5]'
        }`}
      >
        <div className="max-w-md mx-auto relative">
          <div className="absolute top-[-30px] left-[-30px] w-40 h-40 bg-white opacity-10 rounded-full pointer-events-none" />
          <div className="absolute bottom-[20%] right-[-20px] w-24 h-24 bg-white opacity-10 rounded-full pointer-events-none" />

          <div className="relative z-10 flex items-center justify-between mb-6">
            <button
              type="button"
              onClick={() => navigate(-1)}
              aria-label="Kembali"
              className="bg-white/20 hover:bg-white/30 p-2 rounded-full transition backdrop-blur-sm"
            >
              <ArrowLeft weight="bold" className="text-xl" />
            </button>
            <h1 className="text-lg font-bold">Rincian Transaksi</h1>
            <div className="w-9" />
          </div>

          <div className="relative z-10 flex flex-col items-center">
            <div className="w-16 h-16 bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center mb-3 border-2 border-white/30 shadow-inner">
              {isFailed ? (
                <X weight="bold" className="text-3xl text-red-200" />
              ) : isPending ? (
                <ClockCountdown weight="bold" className="text-3xl text-white" />
              ) : (
                <Check weight="bold" className="text-3xl text-white" />
              )}
            </div>
            <p className="font-medium text-white/90 tracking-wide text-sm uppercase">
              {isFailed
                ? 'Transaksi Gagal'
                : isPending
                  ? 'Menunggu Pembayaran'
                  : 'Transaksi Berhasil'}
            </p>
            <h2 className="text-4xl font-extrabold mt-2">{formatRupiah(total)}</h2>
          </div>
        </div>
      </div>

      {/* Kartu Struk */}
      <main className="px-5 -mt-20 relative z-20 pb-10 max-w-md mx-auto">
        <div className="bg-white rounded-3xl shadow-[0_12px_32px_-18px_rgba(31,61,88,0.22)] border border-slate-100 overflow-hidden">
          <div className="p-6">
            <div className="flex flex-col gap-4">
              <div className="flex justify-between items-center gap-2">
                <span className="text-slate-400 text-xs font-medium">Layanan</span>
                <span className="text-slate-800 font-bold text-sm text-right">{data.type}</span>
              </div>
              <div className="flex justify-between items-center gap-2">
                <span className="text-slate-400 text-xs font-medium">Metode</span>
                <span className="text-slate-800 font-bold text-sm">{data.method}</span>
              </div>
              <div className="flex justify-between items-center gap-2">
                <span className="text-slate-400 text-xs font-medium">Waktu</span>
                <span className="text-slate-800 font-bold text-sm">{data.dateFull}</span>
              </div>
              {data.paymentRef && (
                <div className="flex justify-between items-center gap-2">
                  <span className="text-slate-400 text-xs font-medium">Kode Bayar / VA</span>
                  <span className="text-slate-800 font-mono font-bold text-xs">
                    {data.paymentRef}
                  </span>
                </div>
              )}
              <div className="flex justify-between items-center gap-2">
                <span className="text-slate-400 text-xs font-medium">ID Transaksi</span>
                <div className="flex items-center gap-2">
                  <span className="text-slate-800 font-bold text-sm">{data.invoiceId}</span>
                  <button
                    type="button"
                    onClick={handleCopyId}
                    aria-label="Salin ID Transaksi"
                    className="text-[#1768A5] hover:text-blue-700"
                  >
                    <Copy weight="bold" />
                  </button>
                  {copied && <span className="text-[10px] font-bold text-green-600">Tersalin!</span>}
                </div>
              </div>
            </div>
          </div>

          <div className="relative h-4 bg-app-canvas">
            <div className="absolute top-1/2 left-4 right-4 dashed-line" />
            <div className="absolute -left-2 top-1/2 -translate-y-1/2 w-4 h-4 bg-app-canvas rounded-full" />
            <div className="absolute -right-2 top-1/2 -translate-y-1/2 w-4 h-4 bg-app-canvas rounded-full" />
          </div>

          <div className="p-6 bg-app-canvas/50">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
              Rincian Pembayaran
            </h3>
            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Nominal</span>
                <span className="text-slate-800 font-semibold">{formatRupiah(data.amount)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Biaya Admin</span>
                <span className="text-slate-800 font-semibold">{formatRupiah(data.fee)}</span>
              </div>
              <div className="dashed-line my-2 w-full" />
              <div className="flex justify-between text-base">
                <span className="text-slate-800 font-bold">Total Bayar</span>
                <span className="text-[#1768A5] font-extrabold">{formatRupiah(total)}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 space-y-3">
          {isPending && (
            <button
              type="button"
              onClick={() => setGatewayOpen(true)}
              className="w-full bg-amber-500 hover:bg-amber-600 text-white font-bold py-3.5 rounded-xl shadow-[0_12px_32px_-18px_rgba(31,61,88,0.22)] active:scale-[0.98] transition flex items-center justify-center gap-2"
            >
              <QrCode weight="bold" className="text-xl" />
              Selesaikan Pembayaran
            </button>
          )}

          <button
            type="button"
            onClick={handleSaveReceipt}
            className="w-full bg-[#1768A5] text-white font-bold py-3.5 rounded-xl shadow-[0_12px_32px_-18px_rgba(31,61,88,0.22)] shadow-blue-200 active:scale-[0.98] transition flex items-center justify-center gap-2 hover:bg-bca-dark"
          >
            <DownloadSimple weight="bold" className="text-xl" />
            Simpan Bukti Transaksi
          </button>

          <button
            type="button"
            onClick={handleReportIssue}
            className="w-full bg-white text-slate-600 font-bold py-3.5 rounded-xl border border-slate-200 active:scale-[0.98] transition flex items-center justify-center gap-2 hover:bg-app-canvas"
          >
            <WarningCircle weight="bold" className="text-xl" />
            Laporkan Masalah
          </button>
        </div>
      </main>

      <GatewayModal
        transaction={data}
        isOpen={gatewayOpen}
        onClose={() => setGatewayOpen(false)}
        onConfirmPaid={async (trx) => {
          const res = await confirmPendingTransaction(trx);
          if (res?.ok) setGatewayOpen(false);
          return res;
        }}
        onCancelPayment={async (trx) => {
          const res = await cancelPendingTransaction(trx);
          if (res?.ok) setGatewayOpen(false);
          return res;
        }}
      />

      <Modal
        isOpen={Boolean(modalState)}
        onClose={() => setModalState(null)}
        title={modalState?.title}
        message={modalState?.message}
        confirmText={modalState?.confirmText}
        onConfirm={modalState?.onConfirm}
      />
    </div>
  );
}
