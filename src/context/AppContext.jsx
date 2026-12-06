import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ANNOUNCEMENTS,
  BANNERS,
  FAQ_ITEMS,
  INITIAL_BILLS,
  INITIAL_KIOS,
  INITIAL_NOTIFICATIONS,
  INITIAL_TRANSACTIONS,
  INITIAL_USER,
  RETRIBUTION_PERIODS,
} from '../data/mockData';
import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';
import {
  cancelPendingTransactionRpc,
  changeTransactionPinRpc,
  confirmPendingTransactionRpc,
  createKiosRecord,
  fetchMerchantBundle,
  fetchPublicContent,
  markAllNotificationsReadRecord,
  markNotificationReadRecord,
  processRetributionPaymentRpc,
  processTopUpRpc,
  recordKiosTransactionRpc,
  registerMerchant,
  signInMerchant,
  signOutMerchant,
  updateKiosRecord,
  updateProfileRecord,
  uploadAvatarPhoto,
  uploadKiosPhoto,
} from '../services/pascerApi';
import { AppContext } from './useApp';

const STORAGE_KEY = 'pasar_cerdas_react_state_v1';

function loadInitialState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch {
    // Abaikan jika storage korup dan gunakan state default
  }
  return null;
}

function generateOtpCode() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

export function AppProvider({ children }) {
  const saved = useMemo(() => loadInitialState(), []);

  const [auth, setAuth] = useState(
    saved?.auth ?? {
      isLoggedIn: false,
      pendingOtp: false,
      phone: '',
      expectedOtp: '',
      supabaseUserId: null,
    }
  );

  const [user, setUser] = useState({
    ...INITIAL_USER,
    avatarUrl: null,
    role: 'merchant',
    ...(saved?.user ?? {}),
  });
  const [localPin, setLocalPin] = useState(saved?.localPin ?? '123456');
  const [isSaldoHidden, setIsSaldoHidden] = useState(saved?.isSaldoHidden ?? true);

  const [kiosList, setKiosList] = useState(
    saved?.kiosList?.length > 0 ? saved.kiosList : [saved?.kios ?? INITIAL_KIOS]
  );
  const [activeKiosId, setActiveKiosId] = useState(
    saved?.activeKiosId ?? saved?.kios?.dbId ?? saved?.kios?.idLapak ?? INITIAL_KIOS.idLapak
  );

  const kios = useMemo(() => {
    return (
      kiosList.find((k) => (k.dbId || k.idLapak) === activeKiosId) || kiosList[0] || INITIAL_KIOS
    );
  }, [kiosList, activeKiosId]);

  const [bills, setBills] = useState(saved?.bills ?? INITIAL_BILLS);
  const [transactions, setTransactions] = useState(saved?.transactions ?? INITIAL_TRANSACTIONS);
  const [notifications, setNotifications] = useState(
    saved?.notifications ?? INITIAL_NOTIFICATIONS
  );
  const [announcements, setAnnouncements] = useState(ANNOUNCEMENTS);
  const [banners, setBanners] = useState(BANNERS);
  const [faqs, setFaqs] = useState(FAQ_ITEMS);
  const [retributionPeriods, setRetributionPeriods] = useState(RETRIBUTION_PERIODS);

  const defaultPeriod = RETRIBUTION_PERIODS.current;
  const [pendingPayment, setPendingPayment] = useState(
    saved?.pendingPayment ?? {
      billId: null,
      periodKey: defaultPeriod.key,
      periodLabel: defaultPeriod.label,
      kebersihan: defaultPeriod.kebersihan,
      keamanan: defaultPeriod.keamanan,
      harian: defaultPeriod.harian,
      adminFee: defaultPeriod.adminFee,
      lateFee: defaultPeriod.lateFee,
      total:
        defaultPeriod.kebersihan +
        defaultPeriod.keamanan +
        defaultPeriod.harian +
        defaultPeriod.adminFee +
        defaultPeriod.lateFee,
    }
  );

  const refreshPublicContent = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) return;
    try {
      const pub = await fetchPublicContent();
      if (!pub) return;
      if (pub.announcements?.length > 0) setAnnouncements(pub.announcements);
      if (pub.banners?.length > 0) setBanners(pub.banners);
      if (pub.faqs?.length > 0) setFaqs(pub.faqs);
      if (pub.retributionPeriods && Object.keys(pub.retributionPeriods).length > 0) {
        setRetributionPeriods(pub.retributionPeriods);
      }
    } catch (err) {
      console.error('Gagal memuat konten publik Supabase:', err);
    }
  }, []);

  const syncFromSupabase = useCallback(async (userId) => {
    if (!isSupabaseConfigured || !userId) return;
    try {
      const bundle = await fetchMerchantBundle(userId);
      if (!bundle) return;
      if (bundle.profile) setUser(bundle.profile);
      if (bundle.kiosList?.length > 0) {
        setKiosList(bundle.kiosList);
        setActiveKiosId((prev) => {
          const exists = bundle.kiosList.some((k) => (k.dbId || k.idLapak) === prev);
          return exists ? prev : bundle.kiosList[0].dbId || bundle.kiosList[0].idLapak;
        });
      }
      if (bundle.bills) setBills(bundle.bills);
      if (bundle.transactions) setTransactions(bundle.transactions);
      if (bundle.notifications) setNotifications(bundle.notifications);
    } catch (err) {
      console.error('Gagal memuat data dari Supabase:', err);
    }
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return undefined;

    let cancelled = false;
    fetchPublicContent()
      .then((pub) => {
        if (cancelled || !pub) return;
        if (pub.announcements?.length > 0) setAnnouncements(pub.announcements);
        if (pub.banners?.length > 0) setBanners(pub.banners);
        if (pub.faqs?.length > 0) setFaqs(pub.faqs);
        if (pub.retributionPeriods && Object.keys(pub.retributionPeriods).length > 0) {
          setRetributionPeriods(pub.retributionPeriods);
        }
      })
      .catch((err) => console.error('Gagal memuat konten publik Supabase:', err));

    supabase.auth.getSession().then(({ data }) => {
      const sessionUser = data.session?.user;
      if (sessionUser) {
        setAuth((prev) => ({
          ...prev,
          supabaseUserId: sessionUser.id,
        }));
        syncFromSupabase(sessionUser.id);
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      const sessionUser = session?.user;
      if (sessionUser) {
        setAuth((prev) => ({ ...prev, supabaseUserId: sessionUser.id }));
        syncFromSupabase(sessionUser.id);
      }
    });

    return () => {
      cancelled = true;
      listener?.subscription?.unsubscribe();
    };
  }, [syncFromSupabase]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          auth,
          user,
          localPin,
          isSaldoHidden,
          kios,
          kiosList,
          activeKiosId,
          bills,
          transactions,
          notifications,
          pendingPayment,
        })
      );
    } catch {
      // Abaikan error kuota localStorage
    }
  }, [
    auth,
    user,
    localPin,
    isSaldoHidden,
    kios,
    kiosList,
    activeKiosId,
    bills,
    transactions,
    notifications,
    pendingPayment,
  ]);

  const startLogin = async (phone, password = 'admin') => {
    let supabaseUserId = null;

    if (isSupabaseConfigured) {
      const { user: sbUser, error } = await signInMerchant(phone, password);
      if (error) {
        return { ok: false, error };
      }
      supabaseUserId = sbUser?.id || null;
      if (supabaseUserId) {
        await syncFromSupabase(supabaseUserId);
      }
    }

    const expectedOtp = generateOtpCode();
    setAuth({ isLoggedIn: false, pendingOtp: true, phone, expectedOtp, supabaseUserId });
    setUser((prev) => ({ ...prev, phone }));
    return { ok: true, expectedOtp };
  };

  const registerAccount = async ({ phone, password, name, namaKios }) => {
    let supabaseUserId = null;

    if (isSupabaseConfigured) {
      const { user: sbUser, error } = await registerMerchant({ phone, password, name, namaKios });
      if (error) {
        return { ok: false, error };
      }
      supabaseUserId = sbUser?.id || null;
      if (supabaseUserId) {
        await syncFromSupabase(supabaseUserId);
      }
    } else {
      setUser((prev) => ({ ...prev, name: name || prev.name, phone }));
      if (namaKios) {
        setKiosList((prev) =>
          prev.map((item, idx) => (idx === 0 ? { ...item, namaKios } : item))
        );
      }
    }

    const expectedOtp = generateOtpCode();
    setAuth({ isLoggedIn: false, pendingOtp: true, phone, expectedOtp, supabaseUserId });
    return { ok: true, expectedOtp };
  };

  const resendOtp = () => {
    const nextOtp = generateOtpCode();
    setAuth((prev) => ({ ...prev, expectedOtp: nextOtp }));
    return nextOtp;
  };

  const completeOtp = () => {
    setAuth((prev) => ({ ...prev, isLoggedIn: true, pendingOtp: false, expectedOtp: '' }));
  };

  const logout = async () => {
    if (isSupabaseConfigured) {
      await signOutMerchant();
    }
    setAuth({
      isLoggedIn: false,
      pendingOtp: false,
      phone: '',
      expectedOtp: '',
      supabaseUserId: null,
    });
  };

  const toggleSaldoVisibility = () => {
    setIsSaldoHidden((prev) => !prev);
  };

  const updateKios = async (updates, photoFile = null) => {
    let nextUpdates = { ...updates };
    if (photoFile && isSupabaseConfigured && auth.supabaseUserId) {
      try {
        const publicUrl = await uploadKiosPhoto(auth.supabaseUserId, photoFile);
        if (publicUrl) {
          nextUpdates = { ...nextUpdates, photoUrl: publicUrl };
        }
      } catch (err) {
        console.error('Gagal unggah foto kios ke Supabase Storage:', err);
      }
    }

    const targetKey = kios.dbId || kios.idLapak;
    setKiosList((prev) =>
      prev.map((item) => ((item.dbId || item.idLapak) === targetKey ? { ...item, ...nextUpdates } : item))
    );

    if (isSupabaseConfigured && auth.supabaseUserId && kios.dbId) {
      try {
        const updated = await updateKiosRecord(auth.supabaseUserId, kios.dbId, nextUpdates);
        if (updated) {
          setKiosList((prev) =>
            prev.map((item) => (item.dbId === updated.dbId ? updated : item))
          );
        }
      } catch (err) {
        console.error('Gagal update kios ke Supabase:', err);
      }
    }
  };

  const addKios = async (kiosInput) => {
    if (isSupabaseConfigured && auth.supabaseUserId) {
      try {
        const created = await createKiosRecord(auth.supabaseUserId, kiosInput);
        if (created) {
          setKiosList((prev) => [...prev, created]);
          setActiveKiosId(created.dbId);
          return { ok: true, kios: created };
        }
      } catch (err) {
        return { ok: false, error: err.message || 'Gagal menambah kios baru.' };
      }
    }

    const localCreated = {
      ...INITIAL_KIOS,
      ...kiosInput,
      dbId: undefined,
      status: 'Aktif',
      photoUrl: null,
    };
    setKiosList((prev) => [...prev, localCreated]);
    setActiveKiosId(localCreated.idLapak);
    return { ok: true, kios: localCreated };
  };

  const updateUser = async (updates, avatarFile = null) => {
    let nextUpdates = { ...updates };
    if (avatarFile && isSupabaseConfigured && auth.supabaseUserId) {
      try {
        const publicUrl = await uploadAvatarPhoto(auth.supabaseUserId, avatarFile);
        if (publicUrl) {
          nextUpdates = { ...nextUpdates, avatarUrl: publicUrl };
        }
      } catch (err) {
        console.error('Gagal unggah avatar ke Supabase Storage:', err);
      }
    }

    setUser((prev) => ({ ...prev, ...nextUpdates }));
    if (isSupabaseConfigured && auth.supabaseUserId) {
      try {
        const updated = await updateProfileRecord(auth.supabaseUserId, nextUpdates);
        if (updated) setUser(updated);
      } catch (err) {
        console.error('Gagal update profil ke Supabase:', err);
      }
    }
  };

  const changeTransactionPin = async (oldPin, newPin) => {
    if (!/^\d{6}$/.test(newPin)) {
      return { ok: false, error: 'PIN baru harus terdiri dari 6 digit angka.' };
    }
    if (isSupabaseConfigured && auth.supabaseUserId) {
      try {
        await changeTransactionPinRpc(oldPin, newPin);
      } catch (err) {
        return { ok: false, error: err.message || 'Gagal memperbarui PIN transaksi.' };
      }
    } else {
      if (oldPin !== localPin) {
        return { ok: false, error: 'PIN lama tidak sesuai.' };
      }
      setLocalPin(newPin);
    }
    return { ok: true };
  };

  const toggleNotifPayment = () => {
    const nextValue = !user.notifPaymentEnabled;
    updateUser({ notifPaymentEnabled: nextValue });
  };

  const topUpSaldo = async (amount, method = 'Transfer Bank', pin = '123456', instant = false) => {
    const nominal = Number(amount) || 0;
    if (nominal <= 0) return { ok: false, error: 'Nominal top up harus lebih dari 0.' };

    if (isSupabaseConfigured && auth.supabaseUserId) {
      try {
        const res = await processTopUpRpc(nominal, method, pin, instant);
        if (res) {
          setUser((prev) => ({ ...prev, saldo: res.saldo }));
          await syncFromSupabase(auth.supabaseUserId);
          return { ok: true, transaction: res.transaction };
        }
      } catch (err) {
        return { ok: false, error: err.message || 'Gagal memproses top up.' };
      }
    }

    if (pin !== localPin) {
      return { ok: false, error: 'PIN transaksi tidak valid.' };
    }

    const fee = 1500;
    const newId = `L${Date.now().toString().slice(-4)}`;
    const nowTime = new Date().toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
    });

    if (instant) {
      setUser((prev) => ({ ...prev, saldo: prev.saldo + nominal }));
    }

    const newTrx = {
      id: newId,
      type: 'Top Up Saldo',
      category: 'Top Up',
      direction: 'income',
      dateGroup: 'Hari Ini',
      timeLabel: `${nowTime} WIB`,
      dateFull: `Hari ini • ${nowTime}`,
      method,
      invoiceId: `TOP/2026/${newId}`,
      amount: nominal,
      fee,
      status: instant ? 'success' : 'pending',
      icon: 'wallet',
      source: 'topup',
      paymentRef: instant ? null : `8890${newId}`,
      expiresAt: instant ? null : new Date(Date.now() + 15 * 60 * 1000).toISOString(),
    };

    setTransactions((prev) => [newTrx, ...prev]);

    if (instant && user.notifPaymentEnabled) {
      setNotifications((prev) => [
        {
          id: `N${Date.now()}`,
          group: 'Hari Ini',
          title: 'Top Up Saldo Berhasil',
          detail: `Baru saja • Saldo bertambah Rp ${nominal.toLocaleString('id-ID')} via ${method}`,
          badge: 'BERHASIL',
          type: 'success',
          isRead: false,
          targetRoute: `/history/${newId}`,
        },
        ...prev,
      ]);
    }

    return { ok: true, transaction: newTrx };
  };

  const completePayment = async (method, pin = '123456', instant = false) => {
    const amountWithoutAdmin =
      pendingPayment.kebersihan +
      pendingPayment.keamanan +
      pendingPayment.harian +
      pendingPayment.lateFee;
    const fee = pendingPayment.adminFee;
    const total = pendingPayment.total;

    if (method === 'Saldo Retribusi' && user.saldo < total) {
      return { ok: false, error: 'Saldo Retribusi tidak mencukupi untuk pembayaran ini.' };
    }

    const shouldInstant = method === 'Saldo Retribusi' || instant;

    if (isSupabaseConfigured && auth.supabaseUserId) {
      try {
        const matchedBill = bills.find((b) => b.id === pendingPayment.billId);
        const res = await processRetributionPaymentRpc(
          pendingPayment,
          matchedBill?.dbId || null,
          method,
          pin,
          shouldInstant
        );
        if (res) {
          setUser((prev) => ({ ...prev, saldo: res.saldo }));
          await syncFromSupabase(auth.supabaseUserId);
          return { ok: true, transaction: res.transaction };
        }
      } catch (err) {
        return { ok: false, error: err.message || 'Gagal memproses pembayaran di Supabase.' };
      }
    }

    if (pin !== localPin) {
      return { ok: false, error: 'PIN transaksi tidak valid.' };
    }

    if (shouldInstant) {
      if (method === 'Saldo Retribusi') {
        setUser((prev) => ({ ...prev, saldo: prev.saldo - total }));
      }
      if (pendingPayment.billId) {
        setBills((prev) =>
          prev.map((bill) =>
            bill.id === pendingPayment.billId ? { ...bill, status: 'paid' } : bill
          )
        );
      }
    }

    const newId = `R${Date.now().toString().slice(-4)}`;
    const nowTime = new Date().toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
    });

    const newTrx = {
      id: newId,
      billId: pendingPayment.billId,
      type: `Retribusi ${pendingPayment.periodLabel}`,
      category: 'Retribusi',
      direction: 'expense',
      dateGroup: 'Hari Ini',
      timeLabel: `${nowTime} WIB`,
      dateFull: `Hari ini • ${nowTime}`,
      method,
      invoiceId: `INV/2026/${newId}`,
      amount: amountWithoutAdmin,
      fee,
      status: shouldInstant ? 'success' : 'pending',
      icon: 'receipt',
      source: 'retribution',
      paymentRef: shouldInstant ? null : `${method === 'QRIS' ? 'QRIS-PASCER-' : '1100'}${newId}`,
      expiresAt: shouldInstant ? null : new Date(Date.now() + 15 * 60 * 1000).toISOString(),
    };

    setTransactions((prev) => [newTrx, ...prev]);

    if (shouldInstant && user.notifPaymentEnabled) {
      setNotifications((prev) => [
        {
          id: `N${Date.now()}`,
          group: 'Hari Ini',
          title: 'Pembayaran Retribusi Berhasil',
          detail: `Baru saja • ${kios.idLapak} (${pendingPayment.periodLabel}) sebesar Rp ${total.toLocaleString('id-ID')}`,
          badge: 'BERHASIL',
          type: 'success',
          isRead: false,
          targetRoute: `/history/${newId}`,
        },
        ...prev,
      ]);
    }

    return { ok: true, transaction: newTrx };
  };

  const confirmPendingTransaction = async (trx) => {
    if (!trx) return { ok: false, error: 'Transaksi tidak ditemukan.' };
    if (isSupabaseConfigured && auth.supabaseUserId && trx.dbId) {
      try {
        const res = await confirmPendingTransactionRpc(trx.dbId);
        if (res) {
          setUser((prev) => ({ ...prev, saldo: res.saldo }));
          await syncFromSupabase(auth.supabaseUserId);
          return { ok: true, transaction: res.transaction };
        }
      } catch (err) {
        return { ok: false, error: err.message || 'Gagal mengonfirmasi pembayaran.' };
      }
    }

    setTransactions((prev) =>
      prev.map((item) => (item.id === trx.id ? { ...item, status: 'success' } : item))
    );
    if (trx.category === 'Top Up') {
      setUser((prev) => ({ ...prev, saldo: prev.saldo + trx.amount }));
    } else if (trx.billId) {
      setBills((prev) =>
        prev.map((bill) => (bill.id === trx.billId ? { ...bill, status: 'paid' } : bill))
      );
    }
    return { ok: true, transaction: { ...trx, status: 'success' } };
  };

  const cancelPendingTransaction = async (trx) => {
    if (!trx) return { ok: false, error: 'Transaksi tidak ditemukan.' };
    if (isSupabaseConfigured && auth.supabaseUserId && trx.dbId) {
      try {
        const updated = await cancelPendingTransactionRpc(trx.dbId);
        await syncFromSupabase(auth.supabaseUserId);
        return { ok: true, transaction: updated };
      } catch (err) {
        return { ok: false, error: err.message || 'Gagal membatalkan transaksi.' };
      }
    }

    setTransactions((prev) =>
      prev.map((item) => (item.id === trx.id ? { ...item, status: 'failed' } : item))
    );
    return { ok: true, transaction: { ...trx, status: 'failed' } };
  };

  const recordKiosTransaction = async ({ type, direction, method, amount }) => {
    const nominal = Number(amount) || 0;
    if (nominal <= 0) return { ok: false, error: 'Nominal harus lebih dari 0.' };

    if (isSupabaseConfigured && auth.supabaseUserId && kios.dbId) {
      try {
        const created = await recordKiosTransactionRpc(kios.dbId, {
          type,
          direction,
          method,
          amount: nominal,
        });
        await syncFromSupabase(auth.supabaseUserId);
        return { ok: true, transaction: created };
      } catch (err) {
        return { ok: false, error: err.message || 'Gagal mencatat transaksi kios.' };
      }
    }

    const newId = `K${Date.now().toString().slice(-4)}`;
    const nowTime = new Date().toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
    });
    const newTrx = {
      id: newId,
      kiosId: kios.dbId || kios.idLapak,
      type,
      category: 'Lainnya',
      direction,
      dateGroup: 'Hari Ini',
      timeLabel: `${nowTime} WIB`,
      dateFull: `Hari ini • ${nowTime}`,
      method,
      invoiceId: `POS/2026/${newId}`,
      amount: nominal,
      fee: 0,
      status: 'success',
      icon: direction === 'income' ? 'plus' : 'minus',
      source: 'kios',
    };
    setTransactions((prev) => [newTrx, ...prev]);
    return { ok: true, transaction: newTrx };
  };

  const markNotificationRead = (id) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
    );
    if (isSupabaseConfigured && auth.supabaseUserId) {
      markNotificationReadRecord(auth.supabaseUserId, id).catch(() => {});
    }
  };

  const markAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    if (isSupabaseConfigured && auth.supabaseUserId) {
      markAllNotificationsReadRecord(auth.supabaseUserId).catch(() => {});
    }
  };

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications]
  );

  const activeBills = useMemo(
    () => bills.filter((b) => b.status !== 'paid'),
    [bills]
  );

  const paidBills = useMemo(
    () => bills.filter((b) => b.status === 'paid'),
    [bills]
  );

  const value = {
    auth,
    user,
    isSaldoHidden,
    kios,
    kiosList,
    activeKiosId,
    setActiveKiosId,
    bills,
    activeBills,
    paidBills,
    transactions,
    notifications,
    announcements,
    banners,
    faqs,
    retributionPeriods,
    unreadCount,
    pendingPayment,
    isSupabaseConfigured,
    setPendingPayment,
    startLogin,
    registerAccount,
    resendOtp,
    completeOtp,
    logout,
    toggleSaldoVisibility,
    updateKios,
    addKios,
    updateUser,
    changeTransactionPin,
    toggleNotifPayment,
    topUpSaldo,
    completePayment,
    confirmPendingTransaction,
    cancelPendingTransaction,
    recordKiosTransaction,
    refreshPublicContent,
    markNotificationRead,
    markAllNotificationsRead,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
