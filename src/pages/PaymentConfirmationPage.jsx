import {
  Bank,
  CheckCircle,
  CreditCard,
  Info,
  Invoice,
  LockKey,
  Money,
  PaperPlaneTilt,
  Wallet,
} from '@phosphor-icons/react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import GatewayModal from '../components/GatewayModal';
import Modal from '../components/Modal';
import PageHeader from '../components/PageHeader';
import { useApp } from '../context/useApp';
import { formatRupiah } from '../utils/format';

function QrisLogo() {
  return (
    <svg
      width="28"
      height="28"
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect width="100" height="100" rx="10" fill="white" />
      <rect x="15" y="15" width="25" height="25" rx="3" fill="#D32F2F" />
      <rect x="60" y="15" width="25" height="25" rx="3" fill="#FBC02D" />
      <rect x="15" y="60" width="25" height="25" rx="3" fill="#388E3C" />
      <rect x="60" y="60" width="15" height="15" rx="2" fill="#1768A5" />
      <rect x="78" y="60" width="7" height="7" rx="1" fill="#1768A5" />
      <rect x="60" y="78" width="7" height="7" rx="1" fill="#1768A5" />
    </svg>
  );
}

const PAYMENT_METHODS = [
  {
    id: 'QRIS',
    title: 'QRIS',
    desc: 'Pembayaran non-tunai dari berbagai penyedia.',
    iconBg: 'bg-white',
    renderIcon: () => <QrisLogo />,
  },
  {
    id: 'Bank BJB',
    title: 'Bank BJB',
    desc: 'Pembayaran melalui Virtual Account Bank BJB.',
    iconBg: 'bg-red-100 text-red-600',
    renderIcon: () => <Money weight="bold" className="text-xl" />,
  },
  {
    id: 'Bank Lain',
    title: 'Bank Lain (Transfer)',
    desc: 'Menerima transfer dari bank lain (mis: BCA, Mandiri, BRI).',
    iconBg: 'bg-indigo-100 text-indigo-600',
    renderIcon: () => <Bank weight="bold" className="text-xl" />,
  },
  {
    id: 'Saldo Retribusi',
    title: 'Saldo Retribusi',
    desc: 'Bayar instan langsung memotong saldo aplikasi Anda.',
    iconBg: 'bg-blue-100 text-[#1768A5]',
    renderIcon: () => <Wallet weight="bold" className="text-xl" />,
  },
];

export default function PaymentConfirmationPage() {
  const navigate = useNavigate();
  const {
    user,
    kios,
    pendingPayment,
    completePayment,
    confirmPendingTransaction,
    cancelPendingTransaction,
  } = useApp();

  const [selectedMethod, setSelectedMethod] = useState('QRIS');
  const [pinInput, setPinInput] = useState('');
  const [warningText, setWarningText] = useState('');
  const [verifyOpen, setVerifyOpen] = useState(false);
  const [gatewayTrx, setGatewayTrx] = useState(null);
  const [resultModal, setResultModal] = useState(null);

  const handlePayClick = () => {
    if (!selectedMethod) {
      setWarningText('Anda harus memilih salah satu metode pembayaran untuk melanjutkan transaksi.');
      return;
    }
    setWarningText('');
    setPinInput('');
    setVerifyOpen(true);
  };

  const handleConfirmPayment = async () => {
    if (!/^\d{6}$/.test(pinInput)) {
      setWarningText('Masukkan 6 digit PIN transaksi Anda.');
      setVerifyOpen(false);
      return;
    }

    setVerifyOpen(false);
    const isInstant = selectedMethod === 'Saldo Retribusi';
    const result = await completePayment(selectedMethod, pinInput, isInstant);
    if (!result.ok) {
      setWarningText(result.error);
      return;
    }

    const trx = result.transaction;
    if (trx.status === 'pending') {
      setGatewayTrx(trx);
      return;
    }

    setResultModal({
      title: 'Pembayaran Berhasil',
      message: `Pembayaran menggunakan ${selectedMethod} berhasil!\nID Transaksi: ${trx.invoiceId}\nTotal: ${formatRupiah(pendingPayment.total)}`,
      transactionId: trx.id,
    });
  };

  const handleGatewayConfirm = async (trx) => {
    const res = await confirmPendingTransaction(trx);
    if (!res.ok) return res;
    setGatewayTrx(null);
    setResultModal({
      title: 'Pembayaran Berhasil',
      message: `Pembayaran ${trx.method} berhasil diverifikasi!\nID Transaksi: ${res.transaction.invoiceId}\nTotal: ${formatRupiah(pendingPayment.total)}`,
      transactionId: res.transaction.id,
    });
    return res;
  };

  const handleGatewayCancel = async (trx) => {
    const res = await cancelPendingTransaction(trx);
    if (!res.ok) return res;
    setGatewayTrx(null);
    setWarningText(`Transaksi ${trx.invoiceId} dibatalkan.`);
    return res;
  };

  return (
    <div className="bg-app-canvas min-h-screen pb-24">
      <PageHeader
        title="Konfirmasi Pembayaran"
        backTo="/pay-retribution"
        maxWidthClass="max-w-7xl"
        className="pt-4 pb-8"
      />

      <main className="px-5 -mt-6 relative z-20 max-w-7xl mx-auto">
        {/* Ringkasan Tagihan */}
        <div className="bg-white rounded-2xl p-5 shadow-[0_12px_32px_-18px_rgba(31,61,88,0.22)] mb-4 border border-slate-200/80">
          <h2 className="text-lg font-bold text-slate-800 mb-4 border-b pb-2 flex items-center gap-2">
            <Invoice weight="bold" className="text-[#1768A5]" /> Ringkasan Tagihan
          </h2>

          <div className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">ID Kios/Lokasi</span>
              <span className="font-semibold text-slate-700">
                {kios.idLapak} / {kios.lokasi}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Periode Tagihan</span>
              <span className="font-semibold text-slate-700">{pendingPayment.periodLabel}</span>
            </div>
            <div className="flex justify-between border-t border-dashed border-gray-300 pt-3 mt-3">
              <span className="text-slate-800 font-bold text-base">Total Bayar</span>
              <span className="text-[#1768A5] font-extrabold text-base">
                {formatRupiah(pendingPayment.total)}
              </span>
            </div>
          </div>
        </div>

        {/* Pilih Metode Pembayaran */}
        <div className="bg-white rounded-2xl p-5 shadow-[0_12px_32px_-18px_rgba(31,61,88,0.22)] mb-4 border border-slate-200/80">
          <h2 className="text-lg font-bold text-slate-800 mb-4 border-b pb-2 flex items-center gap-2">
            <CreditCard weight="bold" className="text-[#1768A5]" /> Pilih Metode Pembayaran
          </h2>

          <div className="space-y-3">
            {PAYMENT_METHODS.map((method) => {
              const isSelected = selectedMethod === method.id;
              return (
                <button
                  key={method.id}
                  type="button"
                  onClick={() => {
                    setSelectedMethod(method.id);
                    setWarningText('');
                  }}
                  className={`w-full text-left flex items-center p-3 border-2 rounded-xl cursor-pointer transition ${
                    isSelected
                      ? 'border-[#1768A5] bg-[#EAF3F8] shadow-md shadow-[#1768A5]/10'
                      : 'border-slate-200 bg-white hover:border-[#1768A5]'
                  }`}
                >
                  <div className="flex-grow flex items-center">
                    <div
                      className={`w-8 h-8 min-w-8 flex items-center justify-center rounded-md mr-3 ${method.iconBg}`}
                    >
                      {method.renderIcon()}
                    </div>
                    <div>
                      <p className="font-semibold text-slate-800">
                        {method.title}
                        {method.id === 'Saldo Retribusi' && (
                          <span className="ml-2 text-xs font-bold text-[#1768A5]">
                            ({formatRupiah(user.saldo)})
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-slate-500">{method.desc}</p>
                    </div>
                  </div>
                  <CheckCircle
                    weight="bold"
                    className={`text-2xl transition shrink-0 ${
                      isSelected ? 'text-[#1768A5]' : 'text-slate-300'
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </div>

        {warningText && (
          <div className="text-sm p-4 bg-yellow-100 border border-yellow-300 text-yellow-800 rounded-xl flex items-start gap-3">
            <Info weight="bold" className="text-xl mt-0.5 shrink-0" />
            <span>{warningText}</span>
          </div>
        )}
      </main>

      {/* Tombol Aksi Bawah */}
      <div className="fixed bottom-0 left-0 right-0 p-4 bg-white border-t border-slate-200 z-30 shadow-2xl shadow-gray-200">
        <div className="max-w-7xl mx-auto">
          <button
            type="button"
            onClick={handlePayClick}
            className="w-full bg-[#1768A5] text-white font-bold py-3 rounded-xl transition shadow-[0_12px_32px_-18px_rgba(31,61,88,0.22)] shadow-blue-300/50 hover:bg-[#17466F] flex items-center justify-center gap-2"
          >
            <PaperPlaneTilt weight="bold" className="text-xl" /> Bayar Sekarang
          </button>
        </div>
      </div>

      {/* Modal Verifikasi PIN */}
      <Modal
        isOpen={verifyOpen}
        onClose={() => setVerifyOpen(false)}
        title="Verifikasi PIN Transaksi"
        confirmText="Proses Pembayaran"
        cancelText="Batal"
        confirmVariant="success"
        onConfirm={handleConfirmPayment}
      >
        <div className="space-y-3">
          <p className="text-sm text-slate-600">
            Metode: <strong>{selectedMethod}</strong> • Total:{' '}
            <strong className="text-[#1768A5]">{formatRupiah(pendingPayment.total)}</strong>
          </p>
          <div>
            <label
              htmlFor="paymentPin"
              className="text-xs font-semibold text-slate-600 mb-1 flex items-center gap-1"
            >
              <LockKey weight="bold" /> Masukkan PIN Transaksi (6 digit)
            </label>
            <input
              id="paymentPin"
              type="password"
              inputMode="numeric"
              maxLength={6}
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ''))}
              placeholder="Default demo: 123456"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-[#1768A5]"
            />
          </div>
        </div>
      </Modal>

      <GatewayModal
        transaction={gatewayTrx}
        isOpen={Boolean(gatewayTrx)}
        onClose={() => {
          const trxId = gatewayTrx?.id;
          setGatewayTrx(null);
          navigate(trxId ? `/history/${trxId}` : '/history');
        }}
        onConfirmPaid={handleGatewayConfirm}
        onCancelPayment={handleGatewayCancel}
      />

      {/* Modal Sukses */}
      <Modal
        isOpen={Boolean(resultModal)}
        onClose={() => {
          setResultModal(null);
          navigate('/dashboard');
        }}
        title={resultModal?.title}
        message={resultModal?.message}
        confirmText="Lihat Struk Transaksi"
        cancelText="Ke Beranda"
        onConfirm={() => {
          const trxId = resultModal?.transactionId;
          setResultModal(null);
          navigate(trxId ? `/history/${trxId}` : '/history');
        }}
      />
    </div>
  );
}
