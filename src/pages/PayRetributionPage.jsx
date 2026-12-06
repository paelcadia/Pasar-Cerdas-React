import {
  Calendar,
  CreditCard,
  Receipt,
  Storefront,
  WarningCircle,
} from '@phosphor-icons/react';
import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Modal from '../components/Modal';
import PageHeader from '../components/PageHeader';
import { useApp } from '../context/useApp';
import { formatRupiah } from '../utils/format';

export default function PayRetributionPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const billIdParam = searchParams.get('billId');

  const { user, kios, activeBills, retributionPeriods, setPendingPayment } = useApp();

  const matchedBill = useMemo(
    () => activeBills.find((b) => b.id === billIdParam) || null,
    [activeBills, billIdParam]
  );

  const [selectedOption, setSelectedOption] = useState(
    matchedBill ? `bill:${matchedBill.id}` : 'current'
  );
  const [confirmOpen, setConfirmOpen] = useState(false);

  const billingSummary = useMemo(() => {
    if (selectedOption.startsWith('bill:')) {
      const id = selectedOption.replace('bill:', '');
      const bill = activeBills.find((b) => b.id === id);
      if (bill) {
        return {
          billId: bill.id,
          periodKey: bill.periodKey,
          periodLabel: bill.period,
          kebersihan: bill.kebersihan,
          keamanan: bill.keamanan,
          harian: bill.harian,
          adminFee: bill.adminFee,
          lateFee: bill.lateFee,
          total: bill.kebersihan + bill.keamanan + bill.harian + bill.adminFee + bill.lateFee,
        };
      }
    }

    const period =
      retributionPeriods[selectedOption] ??
      retributionPeriods.current ??
      Object.values(retributionPeriods)[0];
    return {
      billId: null,
      periodKey: period.key,
      periodLabel: period.label,
      kebersihan: period.kebersihan,
      keamanan: period.keamanan,
      harian: period.harian,
      adminFee: period.adminFee,
      lateFee: period.lateFee,
      total:
        period.kebersihan +
        period.keamanan +
        period.harian +
        period.adminFee +
        period.lateFee,
    };
  }, [selectedOption, activeBills, retributionPeriods]);

  const handleProceed = () => {
    setPendingPayment(billingSummary);
    setConfirmOpen(false);
    navigate('/payment-confirmation');
  };

  return (
    <div className="bg-app-canvas min-h-screen pb-24">
      <PageHeader
        title="Bayar Retribusi"
        backTo="/dashboard"
        maxWidthClass="max-w-7xl"
        className="pt-4 pb-8"
      />

      <main className="px-5 -mt-6 relative z-20 max-w-7xl mx-auto">
        {/* Detail Kios */}
        <div className="bg-white rounded-2xl p-5 shadow-[0_12px_32px_-18px_rgba(31,61,88,0.22)] mb-4 border border-slate-200/80">
          <h2 className="text-lg font-bold text-slate-800 mb-4 border-b pb-2 flex items-center gap-2">
            <Storefront weight="bold" className="text-[#1768A5]" /> Detail Kios
          </h2>

          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">ID Kios/Lokasi</span>
              <span className="font-semibold text-slate-700">
                {kios.idLapak} / {kios.lokasi}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Nama Pedagang</span>
              <span className="font-semibold text-slate-700">{user.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Pasar</span>
              <span className="font-semibold text-slate-700">{kios.pasar}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Jenis Dagangan</span>
              <span className="font-semibold text-slate-700">{kios.jenisDagangan}</span>
            </div>
          </div>
        </div>

        {/* Periode Tagihan */}
        <div className="bg-white rounded-2xl p-5 shadow-[0_12px_32px_-18px_rgba(31,61,88,0.22)] mb-4 border border-slate-200/80">
          <h2 className="text-lg font-bold text-slate-800 mb-4 border-b pb-2 flex items-center gap-2">
            <Calendar weight="bold" className="text-[#1768A5]" /> Periode Tagihan
          </h2>
          <label
            htmlFor="billingPeriod"
            className="block text-sm font-medium text-slate-600 mb-1"
          >
            Pilih Bulan / Tagihan <span className="text-red-500">*</span>
          </label>
          <select
            id="billingPeriod"
            value={selectedOption}
            onChange={(e) => setSelectedOption(e.target.value)}
            className="custom-select w-full px-4 py-3 border border-gray-300 rounded-xl bg-white text-slate-800 font-semibold focus:outline-none focus:border-[#1768A5] focus:ring-1 focus:ring-[#1768A5] transition"
          >
            {activeBills.length > 0 && (
              <optgroup label="Tagihan Aktif">
                {activeBills.map((bill) => (
                  <option key={bill.id} value={`bill:${bill.id}`}>
                    {bill.period} ({bill.dueLabel}) — {formatRupiah(bill.amount)}
                  </option>
                ))}
              </optgroup>
            )}
            <optgroup label="Periode Retribusi">
              {Object.values(retributionPeriods).map((period) => (
                <option key={period.key} value={period.key}>
                  {period.label}
                </option>
              ))}
            </optgroup>
          </select>
        </div>

        {/* Rincian Pembayaran */}
        <div className="bg-white rounded-2xl p-5 shadow-md border border-slate-200/80">
          <h2 className="text-lg font-bold text-slate-800 mb-4 border-b pb-2 flex items-center gap-2">
            <Receipt weight="bold" className="text-[#1768A5]" /> Rincian Pembayaran
          </h2>

          <div className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">Retribusi Kebersihan</span>
              <span className="font-medium text-slate-700">
                {formatRupiah(billingSummary.kebersihan)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Retribusi Keamanan</span>
              <span className="font-medium text-slate-700">
                {formatRupiah(billingSummary.keamanan)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Retribusi Harian (Bulanan)</span>
              <span className="font-medium text-slate-700">
                {formatRupiah(billingSummary.harian)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Biaya Administrasi</span>
              <span className="font-medium text-slate-700">
                {formatRupiah(billingSummary.adminFee)}
              </span>
            </div>

            {billingSummary.lateFee > 0 && (
              <div className="flex justify-between text-red-600 font-semibold pt-2 border-t border-dashed">
                <span className="flex items-center gap-1">
                  <WarningCircle weight="bold" /> Denda Keterlambatan
                </span>
                <span>{formatRupiah(billingSummary.lateFee)}</span>
              </div>
            )}
          </div>

          <div className="border-t border-solid border-slate-200 mt-4 pt-4 flex justify-between text-base font-bold text-slate-800">
            <span>Total Pembayaran</span>
            <span className="text-[#1768A5]">{formatRupiah(billingSummary.total)}</span>
          </div>
        </div>
      </main>

      {/* Tombol Aksi Bawah */}
      <div className="fixed bottom-0 left-0 right-0 p-4 bg-white border-t border-slate-200 z-30 shadow-2xl shadow-gray-200">
        <div className="max-w-7xl mx-auto">
          <button
            type="button"
            onClick={() => setConfirmOpen(true)}
            className="w-full bg-[#1768A5] text-white font-bold py-3 rounded-xl transition shadow-[0_12px_32px_-18px_rgba(31,61,88,0.22)] shadow-blue-300/50 hover:bg-[#17466F] flex items-center justify-center gap-2"
          >
            <CreditCard weight="bold" className="text-xl" /> Lanjut Bayar
          </button>
        </div>
      </div>

      <Modal
        isOpen={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Konfirmasi Pembayaran"
        message={`Anda akan melanjutkan ke halaman konfirmasi pembayaran untuk:\n• Periode: ${billingSummary.periodLabel}\n• Total: ${formatRupiah(billingSummary.total)}\n\nLanjutkan proses ini?`}
        confirmText="Proses"
        cancelText="Batal"
        confirmVariant="success"
        onConfirm={handleProceed}
      />
    </div>
  );
}
