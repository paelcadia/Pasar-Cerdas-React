import {
  Megaphone,
  Plus,
  Question,
  Receipt,
  ShieldCheck,
  Storefront,
  Trash,
} from '@phosphor-icons/react';
import { useCallback, useEffect, useState } from 'react';
import PageHeader from '../components/PageHeader';
import { useApp } from '../context/useApp';
import {
  adminCreateAnnouncementRecord,
  adminCreateFaqRecord,
  adminDeleteAnnouncementRecord,
  adminDeleteFaqRecord,
  adminGenerateBillRpc,
  fetchAdminMarketSummaryRpc,
} from '../services/pascerApi';
import { formatRupiah } from '../utils/format';

export default function AdminDashboardPage() {
  const { user, announcements, faqs, refreshPublicContent, isSupabaseConfigured } = useApp();

  const [summary, setSummary] = useState(null);
  const [statusMsg, setStatusMsg] = useState(null);

  const [billForm, setBillForm] = useState({
    kiosId: '',
    periodLabel: 'Desember 2025',
    dueLabel: 'Batas Bayar: 25 Desember 2025',
    kebersihan: '50000',
    keamanan: '30000',
    harian: '15000',
    lateFee: '0',
  });

  const [annForm, setAnnForm] = useState({
    title: '',
    subtitle: '',
    detail: '',
    tone: 'blue',
  });

  const [faqForm, setFaqForm] = useState({
    question: '',
    answer: '',
  });

  const applySummary = useCallback((data) => {
    setSummary(data);
    if (data?.kiosList?.length > 0) {
      setBillForm((prev) => (prev.kiosId ? prev : { ...prev, kiosId: data.kiosList[0].id }));
    }
  }, []);

  const loadSummary = useCallback(async () => {
    if (!isSupabaseConfigured || user.role !== 'admin') return;
    try {
      const data = await fetchAdminMarketSummaryRpc();
      applySummary(data);
    } catch (err) {
      setStatusMsg({ type: 'error', text: err.message });
    }
  }, [applySummary, isSupabaseConfigured, user.role]);

  useEffect(() => {
    if (!isSupabaseConfigured || user.role !== 'admin') return undefined;
    let cancelled = false;
    fetchAdminMarketSummaryRpc()
      .then((data) => {
        if (!cancelled) applySummary(data);
      })
      .catch((err) => {
        if (!cancelled) setStatusMsg({ type: 'error', text: err.message });
      });
    return () => {
      cancelled = true;
    };
  }, [applySummary, isSupabaseConfigured, user.role]);

  if (user.role !== 'admin') {
    return (
      <div className="min-h-screen bg-app-canvas">
        <PageHeader title="Panel Pengelola" backTo="/dashboard" />
        <main className="max-w-md mx-auto p-6">
          <div className="bg-white p-6 rounded-2xl shadow text-center space-y-2 border border-slate-200/80">
            <ShieldCheck weight="fill" className="text-4xl text-red-500 mx-auto" />
            <h2 className="text-base font-bold text-slate-800">Akses Khusus Pengelola Pasar</h2>
            <p className="text-xs text-slate-500">
              Masuk dengan akun pengelola (demo: <code>000000000001</code> / <code>admin</code>)
              untuk mengelola tagihan dan pengumuman pasar.
            </p>
          </div>
        </main>
      </div>
    );
  }

  const handleGenerateBill = async (e) => {
    e.preventDefault();
    if (!billForm.kiosId || !billForm.periodLabel.trim()) return;
    try {
      await adminGenerateBillRpc({
        kiosId: billForm.kiosId,
        periodLabel: billForm.periodLabel.trim(),
        dueLabel: billForm.dueLabel.trim(),
        kebersihan: Number(billForm.kebersihan) || 0,
        keamanan: Number(billForm.keamanan) || 0,
        harian: Number(billForm.harian) || 0,
        lateFee: Number(billForm.lateFee) || 0,
      });
      setStatusMsg({ type: 'success', text: `Tagihan ${billForm.periodLabel} berhasil diterbitkan.` });
      await loadSummary();
    } catch (err) {
      setStatusMsg({ type: 'error', text: err.message });
    }
  };

  const handleAddAnnouncement = async (e) => {
    e.preventDefault();
    if (!annForm.title.trim() || !annForm.detail.trim()) return;
    try {
      await adminCreateAnnouncementRecord(annForm);
      setAnnForm({ title: '', subtitle: '', detail: '', tone: 'blue' });
      await refreshPublicContent();
      setStatusMsg({ type: 'success', text: 'Pengumuman berhasil ditambahkan.' });
    } catch (err) {
      setStatusMsg({ type: 'error', text: err.message });
    }
  };

  const handleDeleteAnnouncement = async (id) => {
    try {
      await adminDeleteAnnouncementRecord(id);
      await refreshPublicContent();
      setStatusMsg({ type: 'success', text: 'Pengumuman dihapus.' });
    } catch (err) {
      setStatusMsg({ type: 'error', text: err.message });
    }
  };

  const handleAddFaq = async (e) => {
    e.preventDefault();
    if (!faqForm.question.trim() || !faqForm.answer.trim()) return;
    try {
      await adminCreateFaqRecord(faqForm);
      setFaqForm({ question: '', answer: '' });
      await refreshPublicContent();
      setStatusMsg({ type: 'success', text: 'FAQ berhasil ditambahkan.' });
    } catch (err) {
      setStatusMsg({ type: 'error', text: err.message });
    }
  };

  const handleDeleteFaq = async (dbId) => {
    if (!dbId) return;
    try {
      await adminDeleteFaqRecord(dbId);
      await refreshPublicContent();
      setStatusMsg({ type: 'success', text: 'FAQ dihapus.' });
    } catch (err) {
      setStatusMsg({ type: 'error', text: err.message });
    }
  };

  return (
    <div className="min-h-screen bg-app-canvas pb-12">
      <PageHeader title="Panel Pengelola Pasar" backTo="/dashboard" maxWidthClass="max-w-4xl" />

      <main className="max-w-4xl mx-auto p-4 space-y-6">
        {statusMsg && (
          <div
            className={`p-3 rounded-xl text-sm font-semibold border ${
              statusMsg.type === 'error'
                ? 'bg-red-50 text-red-700 border-red-200'
                : 'bg-emerald-50 text-emerald-700 border-emerald-200'
            }`}
          >
            {statusMsg.text}
          </div>
        )}

        {/* Ringkasan Pasar */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200/80">
            <p className="text-xs text-slate-500 flex items-center gap-1">
              <Storefront weight="bold" className="text-bca-main" /> Total Lapak
            </p>
            <p className="text-2xl font-extrabold text-slate-800 mt-1">
              {summary?.totalKios ?? 0}
            </p>
          </div>
          <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200/80">
            <p className="text-xs text-slate-500">Tagihan Aktif</p>
            <p className="text-2xl font-extrabold text-amber-600 mt-1">
              {summary?.unpaidBillsCount ?? 0}
            </p>
          </div>
          <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200/80">
            <p className="text-xs text-slate-500">Total Tunggakan</p>
            <p className="text-lg font-extrabold text-red-600 mt-1 truncate">
              {formatRupiah(Number(summary?.unpaidBillsAmount ?? 0))}
            </p>
          </div>
          <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200/80">
            <p className="text-xs text-slate-500">Retribusi Masuk</p>
            <p className="text-lg font-extrabold text-emerald-600 mt-1 truncate">
              {formatRupiah(Number(summary?.paidRetributionAmount ?? 0))}
            </p>
          </div>
        </section>

        {/* Terbitkan Tagihan */}
        <section className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200/80">
          <h2 className="text-base font-bold text-slate-800 mb-4 flex items-center gap-2">
            <Receipt weight="bold" className="text-bca-main" /> Terbitkan Tagihan Retribusi
          </h2>

          <form onSubmit={handleGenerateBill} className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Pilih Kios</label>
              <select
                value={billForm.kiosId}
                onChange={(e) => setBillForm((p) => ({ ...p, kiosId: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-bca-main"
              >
                {(summary?.kiosList || []).map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.namaKios} ({k.idLapak}) — {k.ownerName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Periode</label>
              <input
                type="text"
                value={billForm.periodLabel}
                onChange={(e) => setBillForm((p) => ({ ...p, periodLabel: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-bca-main"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Label Batas Bayar</label>
              <input
                type="text"
                value={billForm.dueLabel}
                onChange={(e) => setBillForm((p) => ({ ...p, dueLabel: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-bca-main"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Kebersihan</label>
                <input
                  type="number"
                  value={billForm.kebersihan}
                  onChange={(e) => setBillForm((p) => ({ ...p, kebersihan: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Keamanan</label>
                <input
                  type="number"
                  value={billForm.keamanan}
                  onChange={(e) => setBillForm((p) => ({ ...p, keamanan: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm outline-none"
                />
              </div>
            </div>
            <div className="md:col-span-2">
              <button
                type="submit"
                className="bg-bca-main hover:bg-bca-dark text-white font-bold text-sm px-5 py-2.5 rounded-xl inline-flex items-center gap-2 transition"
              >
                <Plus weight="bold" /> Kirim Tagihan ke Pedagang
              </button>
            </div>
          </form>
        </section>

        {/* Kelola Pengumuman */}
        <section className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200/80 space-y-4">
          <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
            <Megaphone weight="bold" className="text-bca-main" /> Kelola Pengumuman Pasar
          </h2>

          <form onSubmit={handleAddAnnouncement} className="space-y-2.5">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
              <input
                type="text"
                placeholder="Judul pengumuman"
                value={annForm.title}
                onChange={(e) => setAnnForm((p) => ({ ...p, title: e.target.value }))}
                className="px-3 py-2 border border-gray-300 rounded-xl text-sm outline-none"
              />
              <input
                type="text"
                placeholder="Subjudul singkat"
                value={annForm.subtitle}
                onChange={(e) => setAnnForm((p) => ({ ...p, subtitle: e.target.value }))}
                className="px-3 py-2 border border-gray-300 rounded-xl text-sm outline-none"
              />
              <select
                value={annForm.tone}
                onChange={(e) => setAnnForm((p) => ({ ...p, tone: e.target.value }))}
                className="px-3 py-2 border border-gray-300 rounded-xl text-sm outline-none"
              >
                <option value="blue">Info (Biru)</option>
                <option value="orange">Peringatan (Oranye)</option>
                <option value="green">Acara (Hijau)</option>
              </select>
            </div>
            <textarea
              rows={2}
              placeholder="Detail pengumuman..."
              value={annForm.detail}
              onChange={(e) => setAnnForm((p) => ({ ...p, detail: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm outline-none"
            />
            <button
              type="submit"
              className="bg-bca-main hover:bg-bca-dark text-white font-bold text-xs px-4 py-2 rounded-xl inline-flex items-center gap-1"
            >
              <Plus weight="bold" /> Tambah Pengumuman
            </button>
          </form>

          <div className="divide-y divide-slate-100">
            {announcements.map((item) => (
              <div key={item.id} className="py-2.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-800 truncate">{item.title}</p>
                  <p className="text-xs text-slate-500 truncate">{item.subtitle}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteAnnouncement(item.id)}
                  aria-label="Hapus pengumuman"
                  className="text-red-500 hover:bg-red-50 p-2 rounded-lg transition"
                >
                  <Trash weight="bold" />
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* Kelola FAQ */}
        <section className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200/80 space-y-4">
          <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
            <Question weight="bold" className="text-bca-main" /> Kelola FAQ Panduan
          </h2>

          <form onSubmit={handleAddFaq} className="space-y-2.5">
            <input
              type="text"
              placeholder="Pertanyaan FAQ"
              value={faqForm.question}
              onChange={(e) => setFaqForm((p) => ({ ...p, question: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm outline-none"
            />
            <textarea
              rows={2}
              placeholder="Jawaban FAQ..."
              value={faqForm.answer}
              onChange={(e) => setFaqForm((p) => ({ ...p, answer: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm outline-none"
            />
            <button
              type="submit"
              className="bg-bca-main hover:bg-bca-dark text-white font-bold text-xs px-4 py-2 rounded-xl inline-flex items-center gap-1"
            >
              <Plus weight="bold" /> Tambah FAQ
            </button>
          </form>

          <div className="divide-y divide-slate-100">
            {faqs.map((item) => (
              <div key={item.id} className="py-2.5 flex items-center justify-between gap-3">
                <p className="text-sm font-semibold text-slate-800 truncate">{item.question}</p>
                {item.dbId && (
                  <button
                    type="button"
                    onClick={() => handleDeleteFaq(item.dbId)}
                    aria-label="Hapus FAQ"
                    className="text-red-500 hover:bg-red-50 p-2 rounded-lg transition shrink-0"
                  >
                    <Trash weight="bold" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
