import {
  ArrowsClockwise,
  CaretRight,
  ChartBar,
  CurrencyCircleDollar,
  ListDashes,
  Minus,
  PencilSimpleLine,
  Plus,
  PlusCircle,
  Storefront,
  TrendDown,
  TrendUp,
} from '@phosphor-icons/react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Modal from '../components/Modal';
import PageHeader from '../components/PageHeader';
import { useApp } from '../context/useApp';
import { formatRupiah } from '../utils/format';

export default function KioskuDashboardPage() {
  const {
    kios,
    kiosList,
    activeKiosId,
    setActiveKiosId,
    addKios,
    transactions,
    recordKiosTransaction,
  } = useApp();

  const [posOpen, setPosOpen] = useState(false);
  const [posForm, setPosForm] = useState({
    type: 'Penjualan - Tunai',
    direction: 'income',
    method: 'Tunai',
    amount: '',
  });
  const [posError, setPosError] = useState('');

  const [addKiosOpen, setAddKiosOpen] = useState(false);
  const [kiosForm, setKiosForm] = useState({
    namaKios: '',
    idLapak: '',
    lokasi: '',
    jenisDagangan: 'Sembako & Kebutuhan Dapur',
    nomorKontak: kios.nomorKontak || '000000000000',
  });
  const [kiosError, setKiosError] = useState('');

  const metrics = useMemo(() => {
    const activeSuccess = transactions.filter((t) => t.status === 'success');
    const income = activeSuccess
      .filter((t) => t.direction === 'income')
      .reduce((sum, t) => sum + t.amount, 0);
    const expense = activeSuccess
      .filter((t) => t.direction === 'expense')
      .reduce((sum, t) => sum + t.amount + t.fee, 0);
    return {
      income,
      expense,
      count: activeSuccess.length,
      net: income - expense,
    };
  }, [transactions]);

  const kiosTransactions = transactions.slice(0, 5);

  const handleSavePos = async () => {
    const amount = Number(posForm.amount);
    if (!posForm.type.trim() || amount <= 0) {
      setPosError('Isi keterangan dan nominal lebih dari Rp 0.');
      return;
    }
    const res = await recordKiosTransaction({
      type: posForm.type.trim(),
      direction: posForm.direction,
      method: posForm.method,
      amount,
    });
    if (!res?.ok) {
      setPosError(res?.error || 'Gagal mencatat transaksi.');
      return;
    }
    setPosError('');
    setPosOpen(false);
    setPosForm({ type: 'Penjualan - Tunai', direction: 'income', method: 'Tunai', amount: '' });
  };

  const handleSaveKios = async () => {
    if (!kiosForm.namaKios.trim() || !kiosForm.idLapak.trim() || !kiosForm.lokasi.trim()) {
      setKiosError('Nama kios, ID lapak, dan lokasi wajib diisi.');
      return;
    }
    const res = await addKios({
      namaKios: kiosForm.namaKios.trim(),
      idLapak: kiosForm.idLapak.trim(),
      lokasi: kiosForm.lokasi.trim(),
      jenisDagangan: kiosForm.jenisDagangan.trim() || 'Sembako',
      nomorKontak: kiosForm.nomorKontak.trim() || kios.nomorKontak,
    });
    if (!res?.ok) {
      setKiosError(res?.error || 'Gagal menambah kios.');
      return;
    }
    setKiosError('');
    setAddKiosOpen(false);
    setKiosForm({
      namaKios: '',
      idLapak: '',
      lokasi: '',
      jenisDagangan: 'Sembako & Kebutuhan Dapur',
      nomorKontak: kios.nomorKontak || '000000000000',
    });
  };

  return (
    <div className="min-h-screen bg-app-canvas">
      <PageHeader
        title="Dashboard KiosKU"
        backTo="/dashboard"
        rightSlot={
          <Link
            to="/kiosku/edit"
            className="bg-white/20 hover:bg-white/30 p-2 px-3 rounded-xl transition backdrop-blur-sm active:scale-95 flex items-center gap-2 text-sm font-semibold"
          >
            <PencilSimpleLine weight="bold" className="text-lg" />
            <span className="hidden sm:inline">Edit Kios</span>
          </Link>
        }
      />

      <main className="max-w-md mx-auto p-4 space-y-5 pb-24">
        {/* Informasi Lapak Aktif + Multi Kios */}
        <section className="bg-white p-4 rounded-2xl shadow-[0_12px_32px_-18px_rgba(31,61,88,0.22)] border border-slate-200/80 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-bca-dark flex items-center gap-2">
              <Storefront weight="bold" className="text-lg text-bca-main" /> Lapak Aktif
            </h2>
            <button
              type="button"
              onClick={() => {
                setKiosError('');
                setAddKiosOpen(true);
              }}
              className="text-xs font-bold text-bca-main hover:underline inline-flex items-center gap-1"
            >
              <PlusCircle weight="bold" /> Tambah Lapak
            </button>
          </div>

          {kiosList.length > 1 && (
            <select
              aria-label="Pilih Lapak Aktif"
              value={activeKiosId}
              onChange={(e) => setActiveKiosId(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 bg-app-canvas outline-none focus:border-bca-main"
            >
              {kiosList.map((item) => {
                const key = item.dbId || item.idLapak;
                return (
                  <option key={key} value={key}>
                    {item.namaKios} ({item.idLapak})
                  </option>
                );
              })}
            </select>
          )}

          {kios.photoUrl && (
            <div className="w-full h-36 rounded-xl overflow-hidden border border-slate-200/80 bg-gray-100">
              <img
                src={kios.photoUrl}
                alt={kios.namaKios}
                className="w-full h-full object-cover"
              />
            </div>
          )}

          <div className="space-y-1 text-sm text-slate-700">
            <div className="flex justify-between border-b border-dashed border-slate-200/80 py-1">
              <span className="font-medium text-slate-500 text-xs">Nama Lapak</span>
              <span className="font-semibold text-slate-800 text-sm">{kios.namaKios}</span>
            </div>
            <div className="flex justify-between border-b border-dashed border-slate-200/80 py-1">
              <span className="font-medium text-slate-500 text-xs">ID Lapak</span>
              <span className="font-semibold text-slate-800 text-sm">{kios.idLapak}</span>
            </div>
            <div className="flex justify-between border-b border-dashed border-slate-200/80 py-1">
              <span className="font-medium text-slate-500 text-xs">Lokasi</span>
              <span className="font-semibold text-slate-800 text-sm">{kios.lokasi}</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="font-medium text-slate-500 text-xs">Status</span>
              <span className="font-semibold text-income bg-income/10 px-2 py-0.5 rounded-full text-xs">
                {kios.status}
              </span>
            </div>
          </div>
        </section>

        {/* Ringkasan Metrik Dinamis */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-bca-dark flex items-center gap-2">
              <ChartBar weight="bold" className="text-lg text-bca-main" /> Ringkasan Transaksi
            </h2>
            <button
              type="button"
              onClick={() => {
                setPosError('');
                setPosOpen(true);
              }}
              className="bg-bca-main hover:bg-bca-dark text-white text-xs font-bold px-3 py-1.5 rounded-lg inline-flex items-center gap-1 transition active:scale-95"
            >
              <Plus weight="bold" /> Catat Kasir
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="bg-white p-4 rounded-xl shadow-[0_12px_32px_-18px_rgba(31,61,88,0.22)] border border-slate-200/80 border-t-4 border-t-income">
              <div className="flex items-center justify-between">
                <TrendUp weight="bold" className="text-2xl text-income/80" />
                <span className="text-[10px] font-semibold text-income bg-income/10 px-2 py-0.5 rounded-full">
                  PEMASUKAN
                </span>
              </div>
              <p className="text-lg font-extrabold text-slate-800 mt-2 truncate">
                {formatRupiah(metrics.income)}
              </p>
              <p className="text-[10px] text-slate-500 mt-1 truncate">Total Pemasukan Sukses</p>
            </div>

            <div className="bg-white p-4 rounded-xl shadow-[0_12px_32px_-18px_rgba(31,61,88,0.22)] border border-slate-200/80 border-t-4 border-t-expense">
              <div className="flex items-center justify-between">
                <TrendDown weight="bold" className="text-2xl text-expense/80" />
                <span className="text-[10px] font-semibold text-expense bg-expense/10 px-2 py-0.5 rounded-full">
                  PENGELUARAN
                </span>
              </div>
              <p className="text-lg font-extrabold text-slate-800 mt-2 truncate">
                {formatRupiah(metrics.expense)}
              </p>
              <p className="text-[10px] text-slate-500 mt-1 truncate">Retribusi & operasional</p>
            </div>

            <div className="bg-white p-4 rounded-xl shadow-[0_12px_32px_-18px_rgba(31,61,88,0.22)] border border-slate-200/80 border-t-4 border-t-transaction">
              <div className="flex items-center justify-between">
                <ArrowsClockwise weight="bold" className="text-2xl text-transaction/80" />
                <span className="text-[10px] font-semibold text-transaction bg-transaction/10 px-2 py-0.5 rounded-full">
                  TRANSAKSI
                </span>
              </div>
              <p className="text-lg font-extrabold text-slate-800 mt-2">{metrics.count}</p>
              <p className="text-[10px] text-slate-500 mt-1 truncate">Transaksi Berhasil</p>
            </div>

            <div className="bg-white p-4 rounded-xl shadow-[0_12px_32px_-18px_rgba(31,61,88,0.22)] border border-slate-200/80 border-t-4 border-t-bca-dark">
              <div className="flex items-center justify-between">
                <CurrencyCircleDollar weight="bold" className="text-2xl text-bca-dark/80" />
                <span className="text-[10px] font-semibold text-bca-dark bg-bca-light px-2 py-0.5 rounded-full">
                  ARUS BERSIH
                </span>
              </div>
              <p className="text-lg font-extrabold text-slate-800 mt-2 truncate">
                {formatRupiah(metrics.net)}
              </p>
              <p className="text-[10px] text-slate-500 mt-1 truncate">Pemasukan - Pengeluaran</p>
            </div>
          </div>
        </section>

        {/* Riwayat Transaksi Cepat */}
        <section>
          <div className="flex justify-between items-center mb-3">
            <h2 className="text-base font-bold text-bca-dark flex items-center gap-2">
              <ListDashes weight="bold" className="text-lg text-bca-main" /> 5 Transaksi Terakhir
            </h2>
            <Link
              to="/history"
              className="text-xs font-medium text-bca-main hover:text-bca-dark transition inline-flex items-center gap-1"
            >
              Lihat Semua <CaretRight weight="bold" className="text-xs" />
            </Link>
          </div>

          <div className="space-y-3">
            {kiosTransactions.map((trx) => {
              const isIncome = trx.direction === 'income';
              return (
                <Link
                  key={trx.id}
                  to={`/history/${trx.id}`}
                  className="block bg-white p-3 rounded-xl shadow-sm border border-slate-200/80 active:scale-[0.98] transition hover:shadow-md"
                >
                  <div className="flex justify-between items-start">
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-9 h-9 rounded-lg flex items-center justify-center ${
                          isIncome ? 'bg-income/10 text-income' : 'bg-expense/10 text-expense'
                        }`}
                      >
                        {isIncome ? (
                          <Plus weight="fill" className="text-lg" />
                        ) : (
                          <Minus weight="fill" className="text-lg" />
                        )}
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-slate-800">{trx.type}</h3>
                        <p className="text-xs text-slate-500 mt-0.5">{trx.timeLabel}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p
                        className={`text-sm font-bold ${
                          isIncome ? 'text-income' : 'text-expense'
                        }`}
                      >
                        {isIncome ? '+' : '-'}
                        {formatRupiah(trx.amount)}
                      </p>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full mt-1 inline-block ${
                          trx.status === 'success'
                            ? 'text-income bg-income/10'
                            : trx.status === 'pending'
                              ? 'text-amber-600 bg-amber-50'
                              : 'text-danger bg-danger/10'
                        }`}
                      >
                        {trx.status === 'success'
                          ? 'Selesai'
                          : trx.status === 'pending'
                            ? 'Menunggu'
                            : 'Gagal'}
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      </main>

      {/* Modal Catat Transaksi POS Kios */}
      <Modal
        isOpen={posOpen}
        onClose={() => setPosOpen(false)}
        title="Catat Transaksi Kios"
        confirmText="Simpan Transaksi"
        cancelText="Batal"
        confirmVariant="success"
        onConfirm={handleSavePos}
      >
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Jenis</label>
            <div className="grid grid-cols-2 gap-2">
              {[
                { key: 'income', label: 'Pemasukan', defaultType: 'Penjualan - Tunai' },
                { key: 'expense', label: 'Pengeluaran', defaultType: 'Belanja Stok Barang' },
              ].map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() =>
                    setPosForm((p) => ({ ...p, direction: opt.key, type: opt.defaultType }))
                  }
                  className={`py-2 rounded-lg text-xs font-bold border transition ${
                    posForm.direction === opt.key
                      ? 'bg-bca-light border-bca-main text-bca-main'
                      : 'bg-white border-slate-200 text-slate-600'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Keterangan</label>
            <input
              type="text"
              value={posForm.type}
              onChange={(e) => setPosForm((p) => ({ ...p, type: e.target.value }))}
              placeholder="Contoh: Penjualan Beras 10kg"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-bca-main"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Metode</label>
              <select
                value={posForm.method}
                onChange={(e) => setPosForm((p) => ({ ...p, method: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-bca-main"
              >
                <option value="Tunai">Tunai</option>
                <option value="QRIS">QRIS</option>
                <option value="Transfer">Transfer</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Nominal (Rp)</label>
              <input
                type="number"
                min={500}
                step={500}
                value={posForm.amount}
                onChange={(e) => setPosForm((p) => ({ ...p, amount: e.target.value }))}
                placeholder="50000"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-bca-main"
              />
            </div>
          </div>

          {posError && (
            <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg p-2">
              {posError}
            </p>
          )}
        </div>
      </Modal>

      {/* Modal Tambah Lapak / Kios */}
      <Modal
        isOpen={addKiosOpen}
        onClose={() => setAddKiosOpen(false)}
        title="Tambah Lapak Baru"
        confirmText="Tambah Kios"
        cancelText="Batal"
        onConfirm={handleSaveKios}
      >
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Nama Kios</label>
            <input
              type="text"
              value={kiosForm.namaKios}
              onChange={(e) => setKiosForm((p) => ({ ...p, namaKios: e.target.value }))}
              placeholder="Contoh: Kios Sayur Segar"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-bca-main"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">ID Lapak</label>
              <input
                type="text"
                value={kiosForm.idLapak}
                onChange={(e) => setKiosForm((p) => ({ ...p, idLapak: e.target.value }))}
                placeholder="L-A12 / 002"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-bca-main"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Lokasi</label>
              <input
                type="text"
                value={kiosForm.lokasi}
                onChange={(e) => setKiosForm((p) => ({ ...p, lokasi: e.target.value }))}
                placeholder="Blok A, Lantai 1"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-bca-main"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Jenis Dagangan</label>
            <input
              type="text"
              value={kiosForm.jenisDagangan}
              onChange={(e) => setKiosForm((p) => ({ ...p, jenisDagangan: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-bca-main"
            />
          </div>
          {kiosError && (
            <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg p-2">
              {kiosError}
            </p>
          )}
        </div>
      </Modal>
    </div>
  );
}
