import { supabase } from '../lib/supabaseClient.js';

function formatDateGroup(isoString) {
  if (!isoString) return 'Hari Ini';
  const date = new Date(isoString);
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfItem = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const diffDays = Math.round((startOfToday - startOfItem) / (1000 * 60 * 60 * 24));

  if (diffDays <= 0) return 'Hari Ini';
  if (diffDays === 1) return 'Kemarin';
  return 'Sebelumnya';
}

function formatTimeLabel(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  return `${date.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  })} WIB`;
}

function formatDateFull(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  const datePart = date.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const timePart = date.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  });
  return `${datePart} • ${timePart}`;
}

export function mapProfile(row) {
  return {
    name: row.name || 'Pedagang Demo',
    phone: row.phone || '',
    nik: row.nik || '',
    address: row.address || '',
    saldo: Number(row.saldo ?? 0),
    notifPaymentEnabled: Boolean(row.notif_payment_enabled ?? true),
    avatarUrl: row.avatar_url || null,
    role: row.role || 'merchant',
  };
}

export function mapKios(row) {
  return {
    dbId: row.id,
    namaKios: row.nama_kios,
    idLapak: row.id_lapak,
    lokasi: row.lokasi,
    pasar: row.pasar,
    jenisDagangan: row.jenis_dagangan,
    nomorKontak: row.nomor_kontak,
    jamOperasional: row.jam_operasional,
    deskripsi: row.deskripsi || '',
    status: row.status,
    photoUrl: row.photo_url || null,
  };
}

export function mapBill(row) {
  return {
    id: row.bill_code,
    dbId: row.id,
    kiosId: row.kios_id || null,
    title: row.title,
    period: row.period_label,
    dueLabel: row.due_label,
    status: row.status,
    amount: Number(row.amount),
    periodKey: row.period_key,
    kebersihan: Number(row.kebersihan),
    keamanan: Number(row.keamanan),
    harian: Number(row.harian),
    adminFee: Number(row.admin_fee),
    lateFee: Number(row.late_fee),
  };
}

export function mapTransaction(row) {
  return {
    id: row.trx_code,
    dbId: row.id,
    kiosId: row.kios_id || null,
    type: row.type,
    category: row.category,
    direction: row.direction,
    dateGroup: formatDateGroup(row.occurred_at),
    timeLabel: formatTimeLabel(row.occurred_at),
    dateFull: formatDateFull(row.occurred_at),
    method: row.method,
    invoiceId: row.invoice_id,
    amount: Number(row.amount),
    fee: Number(row.fee),
    status: row.status,
    icon: row.icon || 'receipt',
    source: row.source || 'retribution',
    paymentRef: row.payment_ref || null,
    expiresAt: row.expires_at || null,
  };
}

export function mapNotification(row) {
  return {
    id: row.id,
    group: formatDateGroup(row.created_at),
    title: row.title,
    detail: row.detail,
    badge: row.badge,
    type: row.type,
    isRead: Boolean(row.is_read),
    targetRoute: row.target_route || '/dashboard',
  };
}

export function mapAnnouncement(row) {
  return {
    id: row.id,
    title: row.title,
    subtitle: row.subtitle,
    detail: row.detail,
    tone: row.tone || 'blue',
  };
}

export function mapBanner(row) {
  return {
    id: row.id,
    tag: row.tag,
    title: row.title,
    cta: row.cta,
    gradient: row.gradient,
    to: row.target_route || '/dashboard',
  };
}

export function mapFaq(row) {
  return {
    id: row.code || row.id,
    dbId: row.id,
    question: row.question,
    answer: row.answer,
    steps: Array.isArray(row.steps) ? row.steps : [],
  };
}

export function mapRetributionPeriod(row) {
  return {
    key: row.period_key,
    label: row.label,
    kebersihan: Number(row.kebersihan),
    keamanan: Number(row.keamanan),
    harian: Number(row.harian),
    adminFee: Number(row.admin_fee),
    lateFee: Number(row.late_fee),
  };
}

function toSupabaseAuthPassword(password) {
  // Supabase Auth mewajibkan minimal 6 karakter; akun demo "admin" dipetakan deterministik
  return password === 'admin' ? 'pascer-admin-2025' : password;
}

async function ensureSeedSafe() {
  try {
    await supabase.rpc('ensure_merchant_seed');
  } catch {
    // Abaikan error non-kritis saat seed otomatis
  }
}

export async function signInMerchant(phone, password) {
  if (!supabase) return { user: null, error: null };

  const cleanPhone = phone.replace(/\D/g, '');
  const email = `${cleanPhone}@pascer.local`;
  const authPassword = toSupabaseAuthPassword(password);

  const signInRes = await supabase.auth.signInWithPassword({ email, password: authPassword });
  if (!signInRes.error && signInRes.data?.user) {
    await ensureSeedSafe();
    return { user: signInRes.data.user, error: null };
  }

  // Jika akun demo belum terdaftar, daftarkan otomatis
  if (password === 'admin' && cleanPhone.startsWith('0812')) {
    const signUpRes = await supabase.auth.signUp({
      email,
      password: authPassword,
      options: {
        data: {
          phone: cleanPhone,
          name: cleanPhone === '000000000001' ? 'Pengelola Pasar' : 'Pedagang Demo',
        },
      },
    });
    if (!signUpRes.error && signUpRes.data?.user) {
      if (!signUpRes.data.session) {
        return {
          user: null,
          error: 'Akun berhasil dibuat, namun konfirmasi email masih aktif di Supabase Auth.',
        };
      }
      await ensureSeedSafe();
      return { user: signUpRes.data.user, error: null };
    }
    return { user: null, error: signUpRes.error?.message || 'Gagal mendaftarkan akun.' };
  }

  return { user: null, error: signInRes.error?.message || 'Nomor HP atau kata sandi salah.' };
}

export async function registerMerchant({ phone, password, name, namaKios }) {
  if (!supabase) return { user: null, error: null };

  const cleanPhone = phone.replace(/\D/g, '');
  const email = `${cleanPhone}@pascer.local`;
  const authPassword = toSupabaseAuthPassword(password);

  const signUpRes = await supabase.auth.signUp({
    email,
    password: authPassword,
    options: {
      data: {
        phone: cleanPhone,
        name: name?.trim() || 'Pedagang Pasar',
      },
    },
  });

  if (signUpRes.error || !signUpRes.data?.user) {
    return { user: null, error: signUpRes.error?.message || 'Gagal mendaftarkan akun.' };
  }
  if (!signUpRes.data.session) {
    return {
      user: null,
      error: 'Konfirmasi email masih aktif di Supabase Auth.',
    };
  }

  await ensureSeedSafe();
  if (namaKios?.trim()) {
    await supabase
      .from('kios')
      .update({ nama_kios: namaKios.trim() })
      .eq('owner_id', signUpRes.data.user.id);
  }

  return { user: signUpRes.data.user, error: null };
}

export async function signOutMerchant() {
  if (!supabase) return;
  await supabase.auth.signOut();
}

export async function fetchPublicContent() {
  if (!supabase) return null;

  const [annRes, banRes, faqRes, periodRes] = await Promise.all([
    supabase
      .from('announcements')
      .select('*')
      .eq('is_active', true)
      .order('published_at', { ascending: false }),
    supabase
      .from('banners')
      .select('*')
      .eq('is_active', true)
      .order('sort_order', { ascending: true }),
    supabase.from('faqs').select('*').order('sort_order', { ascending: true }),
    supabase
      .from('retribution_periods')
      .select('*')
      .eq('is_active', true)
      .order('sort_order', { ascending: true }),
  ]);

  const retributionPeriods = {};
  for (const row of periodRes.data || []) {
    const mapped = mapRetributionPeriod(row);
    retributionPeriods[mapped.key] = mapped;
  }

  return {
    announcements: (annRes.data || []).map(mapAnnouncement),
    banners: (banRes.data || []).map(mapBanner),
    faqs: (faqRes.data || []).map(mapFaq),
    retributionPeriods,
  };
}

export async function fetchMerchantBundle(userId) {
  if (!supabase || !userId) return null;

  const queryBundle = () =>
    Promise.all([
      supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
      supabase
        .from('kios')
        .select('*')
        .eq('owner_id', userId)
        .order('created_at', { ascending: true }),
      supabase.from('bills').select('*').eq('owner_id', userId).order('due_date', { ascending: true }),
      supabase
        .from('transactions')
        .select('*')
        .eq('owner_id', userId)
        .order('occurred_at', { ascending: false }),
      supabase
        .from('notifications')
        .select('*')
        .eq('owner_id', userId)
        .order('created_at', { ascending: false }),
    ]);

  let [profileRes, kiosRes, billsRes, trxRes, notifRes] = await queryBundle();

  if (!profileRes.data || !(kiosRes.data?.length > 0)) {
    const { error: seedErr } = await supabase.rpc('ensure_merchant_seed');
    if (!seedErr) {
      [profileRes, kiosRes, billsRes, trxRes, notifRes] = await queryBundle();
    }
  }

  const kiosList = (kiosRes.data || []).map(mapKios);

  return {
    profile: profileRes.data ? mapProfile(profileRes.data) : null,
    kios: kiosList[0] || null,
    kiosList,
    bills: (billsRes.data || []).map(mapBill),
    transactions: (trxRes.data || []).map(mapTransaction),
    notifications: (notifRes.data || []).map(mapNotification),
  };
}

export async function updateProfileRecord(userId, updates) {
  if (!supabase || !userId) return null;
  const payload = {};
  if (updates.name !== undefined) payload.name = updates.name;
  if (updates.phone !== undefined) payload.phone = updates.phone;
  if (updates.nik !== undefined) payload.nik = updates.nik;
  if (updates.address !== undefined) payload.address = updates.address;
  if (updates.avatarUrl !== undefined) payload.avatar_url = updates.avatarUrl;
  if (updates.notifPaymentEnabled !== undefined) {
    payload.notif_payment_enabled = updates.notifPaymentEnabled;
  }

  const { data, error } = await supabase
    .from('profiles')
    .update(payload)
    .eq('id', userId)
    .select()
    .single();

  if (error) throw error;
  return mapProfile(data);
}

export async function updateKiosRecord(userId, kiosDbId, updates) {
  if (!supabase || !userId || !kiosDbId) return null;
  const payload = {};
  if (updates.namaKios !== undefined) payload.nama_kios = updates.namaKios;
  if (updates.nomorKontak !== undefined) payload.nomor_kontak = updates.nomorKontak;
  if (updates.jamOperasional !== undefined) payload.jam_operasional = updates.jamOperasional;
  if (updates.deskripsi !== undefined) payload.deskripsi = updates.deskripsi;
  if (updates.photoUrl !== undefined) payload.photo_url = updates.photoUrl;

  const { data, error } = await supabase
    .from('kios')
    .update(payload)
    .eq('id', kiosDbId)
    .eq('owner_id', userId)
    .select()
    .single();

  if (error) throw error;
  return mapKios(data);
}

export async function createKiosRecord(userId, kiosData) {
  if (!supabase || !userId) return null;
  const { data, error } = await supabase
    .from('kios')
    .insert({
      owner_id: userId,
      nama_kios: kiosData.namaKios,
      id_lapak: kiosData.idLapak,
      lokasi: kiosData.lokasi,
      pasar: kiosData.pasar || 'Pasar Induk Soreang',
      jenis_dagangan: kiosData.jenisDagangan || 'Sembako & Kebutuhan Dapur',
      nomor_kontak: kiosData.nomorKontak,
      jam_operasional: kiosData.jamOperasional || '0800-1700',
      deskripsi: kiosData.deskripsi || '',
      status: 'Aktif',
    })
    .select()
    .single();

  if (error) throw error;
  return mapKios(data);
}

export async function processTopUpRpc(amount, method, pin, instant = false) {
  if (!supabase) return null;
  const { data, error } = await supabase.rpc('process_top_up', {
    p_amount: amount,
    p_method: method,
    p_pin: pin,
    p_instant: instant,
  });
  if (error) throw error;
  return {
    saldo: Number(data.saldo),
    transaction: mapTransaction(data.transaction),
  };
}

export async function processRetributionPaymentRpc(
  pendingPayment,
  billDbId,
  method,
  pin,
  instant = false
) {
  if (!supabase) return null;
  const { data, error } = await supabase.rpc('process_retribution_payment', {
    p_bill_id: billDbId || null,
    p_period_label: pendingPayment.periodLabel,
    p_kebersihan: pendingPayment.kebersihan,
    p_keamanan: pendingPayment.keamanan,
    p_harian: pendingPayment.harian,
    p_admin_fee: pendingPayment.adminFee,
    p_late_fee: pendingPayment.lateFee,
    p_method: method,
    p_pin: pin,
    p_instant: instant,
  });
  if (error) throw error;
  return {
    saldo: Number(data.saldo),
    transaction: mapTransaction(data.transaction),
  };
}

export async function confirmPendingTransactionRpc(transactionDbId) {
  if (!supabase) return null;
  const { data, error } = await supabase.rpc('confirm_pending_transaction', {
    p_transaction_id: transactionDbId,
  });
  if (error) throw error;
  return {
    saldo: Number(data.saldo),
    transaction: mapTransaction(data.transaction),
  };
}

export async function cancelPendingTransactionRpc(transactionDbId) {
  if (!supabase) return null;
  const { data, error } = await supabase.rpc('cancel_pending_transaction', {
    p_transaction_id: transactionDbId,
  });
  if (error) throw error;
  return mapTransaction(data);
}

export async function recordKiosTransactionRpc(kiosDbId, payload) {
  if (!supabase) return null;
  const { data, error } = await supabase.rpc('record_kios_transaction', {
    p_kios_id: kiosDbId,
    p_type: payload.type,
    p_direction: payload.direction,
    p_method: payload.method,
    p_amount: payload.amount,
  });
  if (error) throw error;
  return mapTransaction(data);
}

async function uploadToKiosBucket(userId, prefix, file) {
  if (!supabase || !userId || !file) return null;
  const ext = (file.name?.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
  const filePath = `${userId}/${prefix}-${Date.now()}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from('kios-photos')
    .upload(filePath, file, { upsert: true, contentType: file.type || 'image/jpeg' });

  if (uploadError) throw uploadError;

  const { data } = supabase.storage.from('kios-photos').getPublicUrl(filePath);
  return data?.publicUrl || null;
}

export function uploadKiosPhoto(userId, file) {
  return uploadToKiosBucket(userId, 'kios', file);
}

export function uploadAvatarPhoto(userId, file) {
  return uploadToKiosBucket(userId, 'avatar', file);
}

export async function changeTransactionPinRpc(oldPin, newPin) {
  if (!supabase) return;
  const { error } = await supabase.rpc('change_transaction_pin', {
    p_old_pin: oldPin,
    p_new_pin: newPin,
  });
  if (error) throw error;
}

export async function markNotificationReadRecord(userId, notifId) {
  if (!supabase || !userId) return;
  await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('id', notifId)
    .eq('owner_id', userId);
}

export async function markAllNotificationsReadRecord(userId) {
  if (!supabase || !userId) return;
  await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('owner_id', userId)
    .eq('is_read', false);
}

export async function fetchAdminMarketSummaryRpc() {
  if (!supabase) return null;
  const { data, error } = await supabase.rpc('admin_market_summary');
  if (error) throw error;
  return data;
}

export async function adminGenerateBillRpc(payload) {
  if (!supabase) return null;
  const { data, error } = await supabase.rpc('admin_generate_bill', {
    p_kios_id: payload.kiosId,
    p_period_label: payload.periodLabel,
    p_period_key: payload.periodKey || 'current',
    p_due_label: payload.dueLabel || 'Batas Bayar: Akhir Bulan',
    p_kebersihan: payload.kebersihan ?? 50000,
    p_keamanan: payload.keamanan ?? 30000,
    p_harian: payload.harian ?? 15000,
    p_admin_fee: payload.adminFee ?? 2500,
    p_late_fee: payload.lateFee ?? 0,
  });
  if (error) throw error;
  return mapBill(data);
}

export async function adminCreateAnnouncementRecord(payload) {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('announcements')
    .insert({
      title: payload.title,
      subtitle: payload.subtitle,
      detail: payload.detail,
      tone: payload.tone || 'blue',
      is_active: true,
    })
    .select()
    .single();
  if (error) throw error;
  return mapAnnouncement(data);
}

export async function adminDeleteAnnouncementRecord(id) {
  if (!supabase) return;
  const { error } = await supabase.from('announcements').delete().eq('id', id);
  if (error) throw error;
}

export async function adminCreateFaqRecord(payload) {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('faqs')
    .insert({
      code: `faq-${Date.now().toString().slice(-6)}`,
      question: payload.question,
      answer: payload.answer,
      steps: payload.steps || [],
      sort_order: payload.sortOrder ?? 99,
    })
    .select()
    .single();
  if (error) throw error;
  return mapFaq(data);
}

export async function adminDeleteFaqRecord(dbId) {
  if (!supabase) return;
  const { error } = await supabase.from('faqs').delete().eq('id', dbId);
  if (error) throw error;
}
