import {
  CalendarCheck,
  CheckCircle,
  ClockCountdown,
  ListBullets,
  Receipt,
  WarningCircle,
} from '@phosphor-icons/react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import MobileBottomNav from '../components/MobileBottomNav';
import Modal from '../components/Modal';
import PageHeader from '../components/PageHeader';
import { useApp } from '../context/useApp';
import { formatRupiah } from '../utils/format';

export default function TagihanPage() {
  const navigate = useNavigate();
  const { activeBills, transactions } = useApp();
  const [modalState, setModalState] = useState(null);

  const totalTagihan = activeBills.reduce((sum, bill) => sum + bill.amount, 0);
  const dangerCount = activeBills.filter((b) => b.status === 'danger').length;
  const warningCount = activeBills.filter((b) => b.status === 'warning').length;

  const billPaymentHistory = transactions.filter((t) => t.category === 'Retribusi');

  const handleOpenHistoryDetail = (trx) => {
    setModalState({
      title: 'Simulasi Navigasi',
      message: `Anda akan melihat detail pembayaran untuk ID Transaksi: ${trx.id}.\n\nLanjutkan ke halaman detail riwayat?`,
      confirmText: 'Lihat Detail',
      onConfirm: () => {
        setModalState(null);
        navigate(`/history/${trx.id}`);
      },
    });
  };

  return (
    <div className="min-h-screen flex flex-col bg-app-canvas pb-24">
      <PageHeader title="Tagihan Retribusi Kios" backTo="/dashboard">
        <div className="p-4 mx-4 mb-4 bg-white rounded-xl shadow-[0_16px_40px_-24px_rgba(31,61,88,0.28)] border border-bca-light/50 -translate-y-1">
          <p className="text-xs font-semibold text-slate-500 flex items-center gap-1">
            <CalendarCheck weight="bold" className="text-sm text-bca-main" /> Total Tagihan Aktif
          </p>
          <div className="flex items-end justify-between mt-1 gap-2">
            <span className="text-2xl md:text-3xl font-extrabold text-bca-dark tracking-tight">
              {formatRupiah(totalTagihan)}
            </span>
            <Link
              to={
                activeBills[0]
                  ? `/pay-retribution?billId=${activeBills[0].id}`
                  : '/pay-retribution'
              }
              className="bg-bca-main text-white text-sm font-semibold px-4 py-2 rounded-lg hover:bg-bca-dark transition active:scale-95 shadow-md shadow-bca-main/30 shrink-0"
            >
              Bayar Sekarang
            </Link>
          </div>
          <p className="text-[10px] text-slate-500 mt-2">
            {activeBills.length > 0
              ? `Termasuk ${dangerCount} tagihan jatuh tempo dan ${warningCount} tagihan aktif lainnya.`
              : 'Tidak ada tagihan retribusi yang belum dibayar.'}
          </p>
        </div>
      </PageHeader>

      <main className="flex-grow max-w-md mx-auto p-4 w-full space-y-8">
        {/* Tagihan Belum Dibayar */}
        <section className="space-y-4">
          <h2 className="text-base font-extrabold text-slate-700 flex items-center gap-2">
            <ListBullets weight="bold" className="text-xl text-bca-main" /> Tagihan Belum Dibayar
          </h2>

          {activeBills.length === 0 ? (
            <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200/80 text-center">
              <CheckCircle weight="fill" className="text-4xl text-success mx-auto mb-2" />
              <p className="text-sm font-bold text-slate-800">Semua tagihan bulan ini sudah lunas!</p>
              <p className="text-xs text-slate-500 mt-1">
                Anda masih dapat melakukan pembayaran periode lainnya di menu Bayar Retribusi.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {activeBills.map((bill) => {
                const isDanger = bill.status === 'danger';
                return (
                  <div
                    key={bill.id}
                    onClick={() => navigate(`/pay-retribution?billId=${bill.id}`)}
                    className={`bg-white p-4 rounded-xl shadow-md border-l-4 hover:shadow-[0_12px_32px_-18px_rgba(31,61,88,0.22)] transition active:scale-[0.99] cursor-pointer ${
                      isDanger ? 'border-danger' : 'border-warning'
                    }`}
                  >
                    <div className="flex justify-between items-start gap-3">
                      <div className="flex-grow">
                        <h3 className="text-sm font-bold text-slate-800">{bill.title}</h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Periode: <strong className="font-semibold">{bill.period}</strong>
                        </p>
                        <p
                          className={`text-xs font-medium mt-1 flex items-center gap-1 ${
                            isDanger ? 'text-danger' : 'text-warning'
                          }`}
                        >
                          {isDanger ? (
                            <WarningCircle weight="fill" className="text-sm" />
                          ) : (
                            <ClockCountdown weight="fill" className="text-sm" />
                          )}
                          {bill.dueLabel}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p
                          className={`text-lg font-extrabold ${
                            isDanger ? 'text-danger' : 'text-warning'
                          }`}
                        >
                          {formatRupiah(bill.amount)}
                        </p>
                        <Link
                          to={`/pay-retribution?billId=${bill.id}`}
                          onClick={(e) => e.stopPropagation()}
                          className={`mt-2 inline-block text-white text-xs font-semibold px-3 py-1 rounded-full transition ${
                            isDanger
                              ? 'bg-danger hover:bg-red-600'
                              : 'bg-warning hover:bg-yellow-600'
                          }`}
                        >
                          Bayar
                        </Link>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Riwayat Pembayaran */}
        <section className="space-y-4 pt-2 pb-8">
          <h2 className="text-base font-extrabold text-slate-700 flex items-center gap-2">
            <Receipt weight="bold" className="text-xl text-bca-main" /> Riwayat Pembayaran
          </h2>

          <div className="space-y-3">
            {billPaymentHistory.slice(0, 4).map((trx) => (
              <div
                key={trx.id}
                onClick={() => handleOpenHistoryDetail(trx)}
                className="bg-white p-4 rounded-xl shadow-sm border border-slate-200/80 hover:shadow-md transition active:scale-[0.99] cursor-pointer"
              >
                <div className="flex justify-between items-start gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-success/10 flex items-center justify-center text-success shrink-0">
                      <CheckCircle weight="fill" className="text-xl" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-slate-800">{trx.type}</h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Dibayar via {trx.method} • {trx.timeLabel}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-bold text-success">
                      -{formatRupiah(trx.amount + trx.fee)}
                    </p>
                    <span className="text-[10px] font-bold text-success bg-success/10 px-2 py-0.5 rounded-full mt-1 inline-block">
                      {trx.status === 'success' ? 'Selesai' : 'Gagal'}
                    </span>
                  </div>
                </div>
              </div>
            ))}

            <button
              type="button"
              onClick={() =>
                setModalState({
                  title: 'Riwayat Pembayaran',
                  message:
                    'Anda akan diarahkan ke halaman riwayat transaksi untuk melihat semua pembayaran retribusi yang telah dilakukan.',
                  confirmText: 'Lanjutkan',
                  onConfirm: () => {
                    setModalState(null);
                    navigate('/history');
                  },
                })
              }
              className="w-full text-center text-sm font-semibold text-bca-main hover:text-bca-dark transition py-2 mt-2 border-t border-dashed border-gray-300"
            >
              Lihat Semua Riwayat ({transactions.length})
            </button>
          </div>
        </section>
      </main>

      <MobileBottomNav />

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
