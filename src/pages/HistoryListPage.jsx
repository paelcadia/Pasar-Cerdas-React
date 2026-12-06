import {
  CaretRight,
  Funnel,
  Minus,
  Plus,
  Receipt,
  ShieldCheck,
  Trash,
  TrendDown,
  Wallet,
} from '@phosphor-icons/react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import MobileBottomNav from '../components/MobileBottomNav';
import PageHeader from '../components/PageHeader';
import { useApp } from '../context/useApp';
import { formatRupiah } from '../utils/format';

const FILTER_TABS = ['Semua', 'Retribusi', 'Top Up', 'Lainnya'];

export default function HistoryListPage() {
  const { transactions } = useApp();
  const [activeTab, setActiveTab] = useState('Semua');
  const [statusFilter, setStatusFilter] = useState('all'); // all | success | failed
  const [showFilterBar, setShowFilterBar] = useState(false);

  const totalPengeluaran = useMemo(
    () =>
      transactions
        .filter((t) => t.direction === 'expense' && t.status === 'success')
        .reduce((sum, t) => sum + t.amount + t.fee, 0),
    [transactions]
  );

  const filtered = useMemo(() => {
    return transactions.filter((t) => {
      const matchTab = activeTab === 'Semua' || t.category === activeTab;
      const matchStatus = statusFilter === 'all' || t.status === statusFilter;
      return matchTab && matchStatus;
    });
  }, [transactions, activeTab, statusFilter]);

  const grouped = useMemo(() => {
    const groups = [];
    const seen = new Map();
    filtered.forEach((trx) => {
      const key = trx.dateGroup || 'Lainnya';
      if (!seen.has(key)) {
        const entry = { group: key, items: [] };
        seen.set(key, entry);
        groups.push(entry);
      }
      seen.get(key).items.push(trx);
    });
    return groups;
  }, [filtered]);

  const renderTrxIcon = (trx) => {
    if (trx.icon === 'trash') {
      return {
        box: 'bg-blue-50 text-[#1768A5]',
        Icon: Trash,
      };
    }
    if (trx.icon === 'shield') {
      return {
        box: 'bg-orange-50 text-orange-500',
        Icon: ShieldCheck,
      };
    }
    if (trx.icon === 'wallet') {
      return {
        box: 'bg-green-50 text-green-600',
        Icon: Wallet,
      };
    }
    if (trx.icon === 'plus') {
      return {
        box: 'bg-green-50 text-green-600',
        Icon: Plus,
      };
    }
    if (trx.icon === 'minus') {
      return {
        box: 'bg-red-50 text-red-500',
        Icon: Minus,
      };
    }
    return {
      box: 'bg-blue-50 text-[#1768A5]',
      Icon: Receipt,
    };
  };

  return (
    <div className="bg-app-canvas min-h-screen pb-24">
      <PageHeader
        title="Riwayat Transaksi"
        backTo="/dashboard"
        maxWidthClass="max-w-7xl"
        className="pt-4 pb-28 px-2"
        rightSlot={
          <button
            type="button"
            onClick={() => setShowFilterBar((prev) => !prev)}
            aria-label="Filter status transaksi"
            className="bg-white/20 hover:bg-white/30 p-2 rounded-full transition backdrop-blur-sm"
          >
            <Funnel weight="bold" className="text-xl" />
          </button>
        }
      />

      <main className="px-5 -mt-20 relative z-20 max-w-7xl mx-auto">
        {/* Card Pengeluaran */}
        <div className="bg-white rounded-2xl p-5 shadow-[0_12px_32px_-18px_rgba(31,61,88,0.22)] mb-6 border border-slate-200/80">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-red-100 flex items-center justify-center text-red-600">
                <TrendDown weight="bold" className="text-xl" />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">Pengeluaran Berhasil</p>
                <h2 className="text-xl font-bold text-slate-800 mt-0.5">
                  {formatRupiah(totalPengeluaran)}
                </h2>
              </div>
            </div>
            <Link
              to="/kiosku"
              className="text-[#1768A5] text-sm font-semibold flex items-center gap-1 hover:underline"
            >
              Detail <CaretRight weight="bold" className="text-base" />
            </Link>
          </div>

          {showFilterBar && (
            <div className="mt-4 pt-3 border-t border-slate-200/80 flex items-center gap-2 flex-wrap">
              <span className="text-xs font-semibold text-slate-500 mr-1">Status:</span>
              {[
                { key: 'all', label: 'Semua' },
                { key: 'success', label: 'Berhasil' },
                { key: 'pending', label: 'Menunggu' },
                { key: 'failed', label: 'Gagal' },
              ].map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setStatusFilter(opt.key)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold border transition ${
                    statusFilter === opt.key
                      ? 'bg-bca-light text-bca-main border-bca-main'
                      : 'bg-white text-slate-600 border-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Tab Navigasi Filter */}
        <div className="flex gap-3 overflow-x-auto hide-scrollbar mb-5 py-1">
          {FILTER_TABS.map((tab) => {
            const isActive = activeTab === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`px-5 py-2.5 rounded-full text-sm whitespace-nowrap transition shadow-sm ${
                  isActive
                    ? 'bg-[#EAF3F8] text-[#1768A5] font-semibold border border-[#1768A5]'
                    : 'bg-white text-slate-500 border border-slate-200 hover:bg-app-canvas'
                }`}
              >
                {tab}
              </button>
            );
          })}
        </div>

        {/* Daftar Transaksi */}
        {grouped.length === 0 ? (
          <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200/80 text-center text-sm text-slate-500">
            Tidak ada transaksi yang sesuai filter.
          </div>
        ) : (
          <div className="space-y-6">
            {grouped.map((section) => (
              <div key={section.group}>
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 pl-1">
                  {section.group}
                </p>
                <div className="space-y-3">
                  {section.items.map((trx) => {
                    const { box, Icon } = renderTrxIcon(trx);
                    const isIncome = trx.direction === 'income';
                    const isSuccess = trx.status === 'success';
                    const isPending = trx.status === 'pending';
                    return (
                      <Link
                        key={trx.id}
                        to={`/history/${trx.id}`}
                        className="block bg-white p-4 rounded-2xl shadow-sm border border-slate-200/80 active:scale-[0.98] transition hover:shadow-md"
                      >
                        <div className="flex justify-between items-start gap-3">
                          <div className="flex items-center gap-3">
                            <div
                              className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${box}`}
                            >
                              <Icon weight="fill" className="text-2xl" />
                            </div>
                            <div>
                              <h3 className="text-sm font-bold text-slate-800">{trx.type}</h3>
                              <p className="text-xs text-slate-500 mt-0.5">
                                {trx.timeLabel} • {trx.method}
                              </p>
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <p
                              className={`text-sm font-bold ${
                                isIncome ? 'text-green-600' : 'text-slate-800'
                              }`}
                            >
                              {isIncome ? '+' : '-'}
                              {formatRupiah(trx.amount)}
                            </p>
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full mt-1 inline-block ${
                                isSuccess
                                  ? 'text-green-600 bg-green-50'
                                  : isPending
                                    ? 'text-amber-600 bg-amber-50'
                                    : 'text-red-500 bg-red-50'
                              }`}
                            >
                              {isSuccess ? 'Berhasil' : isPending ? 'Menunggu' : 'Gagal'}
                            </span>
                          </div>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      <MobileBottomNav />
    </div>
  );
}
