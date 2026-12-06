import {
  CheckCircle,
  Checks,
  Info,
  MagnifyingGlass,
  WarningOctagon,
  XCircle,
} from '@phosphor-icons/react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import MobileBottomNav from '../components/MobileBottomNav';
import PageHeader from '../components/PageHeader';
import { useApp } from '../context/useApp';

export default function NotificationPage() {
  const navigate = useNavigate();
  const { notifications, unreadCount, markNotificationRead, markAllNotificationsRead } = useApp();

  const [activeTab, setActiveTab] = useState('all'); // all | unread
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return notifications.filter((n) => {
      const matchTab = activeTab === 'all' || !n.isRead;
      const matchQuery =
        !q || n.title.toLowerCase().includes(q) || n.detail.toLowerCase().includes(q);
      return matchTab && matchQuery;
    });
  }, [notifications, activeTab, query]);

  const grouped = useMemo(() => {
    const groups = [];
    const seen = new Map();
    filtered.forEach((n) => {
      const key = n.group || 'Lainnya';
      if (!seen.has(key)) {
        const entry = { group: key, items: [] };
        seen.set(key, entry);
        groups.push(entry);
      }
      seen.get(key).items.push(n);
    });
    return groups;
  }, [filtered]);

  const typeStyle = (type) => {
    if (type === 'success') {
      return {
        iconBox: 'bg-success/10 text-success',
        badge: 'text-success bg-success/20',
        Icon: CheckCircle,
      };
    }
    if (type === 'warning') {
      return {
        iconBox: 'bg-warning/10 text-warning',
        badge: 'text-warning bg-warning/20',
        Icon: WarningOctagon,
      };
    }
    if (type === 'danger') {
      return {
        iconBox: 'bg-danger/10 text-danger',
        badge: 'text-danger bg-danger/20',
        Icon: XCircle,
      };
    }
    return {
      iconBox: 'bg-info/10 text-info',
      badge: 'text-info bg-info/20',
      Icon: Info,
    };
  };

  const handleNotificationClick = (item) => {
    markNotificationRead(item.id);
    if (item.targetRoute) {
      navigate(item.targetRoute);
    }
  };

  return (
    <div className="min-h-screen bg-app-canvas pb-24">
      <PageHeader
        title="Notifikasi"
        backTo="/dashboard"
        sticky
        rightSlot={
          <div className="flex space-x-2">
            <button
              type="button"
              onClick={() => setSearchOpen((prev) => !prev)}
              aria-label="Cari notifikasi"
              className="bg-white/20 hover:bg-white/30 p-2 rounded-full transition backdrop-blur-sm active:scale-95"
            >
              <MagnifyingGlass weight="bold" className="text-xl" />
            </button>
            <button
              type="button"
              onClick={markAllNotificationsRead}
              title="Tandai Semua Sudah Dibaca"
              aria-label="Tandai semua sudah dibaca"
              className="bg-white/20 hover:bg-white/30 p-2 rounded-full transition backdrop-blur-sm active:scale-95"
            >
              <Checks weight="bold" className="text-xl" />
            </button>
          </div>
        }
      >
        {searchOpen && (
          <div className="px-4 pb-3">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari notifikasi..."
              className="w-full px-3 py-2 rounded-xl text-sm bg-white text-slate-800 placeholder:text-slate-400 outline-none shadow"
            />
          </div>
        )}

        <div className="px-4 pb-4">
          <div className="w-full flex bg-black/15 rounded-xl p-1 shadow-inner">
            <button
              type="button"
              onClick={() => setActiveTab('all')}
              className={`flex-1 text-center py-2 text-sm transition rounded-xl ${
                activeTab === 'all'
                  ? 'font-semibold bg-white text-bca-dark shadow-md'
                  : 'font-medium text-white hover:bg-white/10'
              }`}
            >
              Semua
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('unread')}
              className={`flex-1 text-center py-2 text-sm transition rounded-xl flex items-center justify-center ${
                activeTab === 'unread'
                  ? 'font-semibold bg-white text-bca-dark shadow-md'
                  : 'font-medium text-white hover:bg-white/10'
              }`}
            >
              Belum Dibaca
              {unreadCount > 0 && (
                <span className="text-xs ml-1.5 bg-red-500 text-white rounded-full px-2 py-0.5 font-bold">
                  {unreadCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </PageHeader>

      <main className="max-w-md mx-auto p-4 space-y-3 pb-24">
        {grouped.length === 0 ? (
          <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200/80 text-center text-sm text-slate-500 mt-4">
            {activeTab === 'unread'
              ? 'Semua notifikasi sudah dibaca.'
              : 'Tidak ada notifikasi yang cocok.'}
          </div>
        ) : (
          grouped.map((section) => (
            <div key={section.group} className="space-y-3">
              <p className="text-sm font-bold text-slate-700 pl-1 mt-4">{section.group}</p>
              {section.items.map((item) => {
                const { iconBox, badge, Icon } = typeStyle(item.type);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNotificationClick(item)}
                    className={`w-full text-left block p-4 rounded-2xl active:scale-[0.98] transition relative ${
                      item.isRead
                        ? 'bg-white shadow-sm border border-slate-200 hover:shadow-md'
                        : 'bg-bca-light shadow-md border border-bca-main/20 hover:shadow-[0_12px_32px_-18px_rgba(31,61,88,0.22)]'
                    }`}
                  >
                    <div className="flex items-center gap-3 pr-20">
                      <div
                        className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${iconBox}`}
                      >
                        <Icon weight="fill" className="text-2xl" />
                      </div>
                      <div className="min-w-0">
                        <h3
                          className={`text-sm truncate ${
                            item.isRead
                              ? 'font-medium text-slate-700'
                              : 'font-bold text-slate-800'
                          }`}
                        >
                          {item.title}
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">{item.detail}</p>
                      </div>
                    </div>
                    <span
                      className={`absolute top-4 right-4 text-[10px] font-bold px-2 py-0.5 rounded-full ${badge}`}
                    >
                      {item.badge}
                    </span>
                  </button>
                );
              })}
            </div>
          ))
        )}
      </main>

      <MobileBottomNav />
    </div>
  );
}
