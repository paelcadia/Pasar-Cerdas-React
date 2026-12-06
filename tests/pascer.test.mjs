import assert from 'node:assert/strict';
import test from 'node:test';
import { formatRupiah } from '../src/utils/format.js';
import {
  mapAnnouncement,
  mapBanner,
  mapBill,
  mapFaq,
  mapKios,
  mapNotification,
  mapProfile,
  mapRetributionPeriod,
  mapTransaction,
} from '../src/services/pascerApi.js';

test('formatRupiah formats numeric values in IDR', () => {
  const zero = formatRupiah(0);
  const amount = formatRupiah(125000);
  assert.match(zero, /Rp\s*0/);
  assert.match(amount, /Rp\s*125\.000/);
});

test('mapProfile maps Supabase row including role and avatarUrl', () => {
  const mapped = mapProfile({
    name: 'Siti Aminah',
    phone: '000000000001',
    nik: '3204010001',
    address: 'Soreang',
    saldo: '250000',
    notif_payment_enabled: false,
    avatar_url: 'https://example.com/a.jpg',
    role: 'admin',
  });
  assert.equal(mapped.name, 'Siti Aminah');
  assert.equal(mapped.saldo, 250000);
  assert.equal(mapped.notifPaymentEnabled, false);
  assert.equal(mapped.avatarUrl, 'https://example.com/a.jpg');
  assert.equal(mapped.role, 'admin');
});

test('mapKios and mapBill preserve numeric amounts and ids', () => {
  const kios = mapKios({
    id: 'k-1',
    nama_kios: 'Kios Sayur',
    id_lapak: 'L-A01',
    lokasi: 'Blok A',
    pasar: 'Pasar Induk Soreang',
    jenis_dagangan: 'Sayur',
    nomor_kontak: '08123',
    jam_operasional: '0600-1400',
    status: 'Aktif',
  });
  assert.equal(kios.dbId, 'k-1');
  assert.equal(kios.namaKios, 'Kios Sayur');

  const bill = mapBill({
    id: 'b-1',
    kios_id: 'k-1',
    bill_code: 'T202512',
    title: 'Retribusi Bulanan',
    period_label: 'Desember 2025',
    period_key: 'current',
    due_label: 'Batas 25 Des',
    status: 'warning',
    kebersihan: '50000',
    keamanan: '30000',
    harian: '15000',
    admin_fee: '2500',
    late_fee: '0',
    amount: '97500',
  });
  assert.equal(bill.id, 'T202512');
  assert.equal(bill.amount, 97500);
  assert.equal(bill.kiosId, 'k-1');
});

test('mapTransaction includes gateway paymentRef and expiresAt', () => {
  const trx = mapTransaction({
    id: 't-1',
    kios_id: 'k-1',
    trx_code: 'R123',
    invoice_id: 'INV/2026/R123',
    type: 'Retribusi Desember 2025',
    category: 'Retribusi',
    direction: 'expense',
    method: 'QRIS',
    amount: '95000',
    fee: '2500',
    status: 'pending',
    payment_ref: 'QRIS-PASCER-R123',
    expires_at: '2026-12-06T12:00:00Z',
    occurred_at: '2026-12-06T11:45:00Z',
  });
  assert.equal(trx.id, 'R123');
  assert.equal(trx.status, 'pending');
  assert.equal(trx.paymentRef, 'QRIS-PASCER-R123');
  assert.equal(trx.amount, 95000);
  assert.equal(trx.fee, 2500);
});

test('public content mappers map announcements, banners, faqs, retributionPeriods, and notifications', () => {
  const ann = mapAnnouncement({ id: 'a1', title: 'Info', subtitle: 'Sub', detail: 'Det', tone: 'orange' });
  assert.equal(ann.tone, 'orange');

  const banner = mapBanner({
    id: 'b1',
    tag: 'Promo',
    title: 'Bayar',
    cta: 'Cek',
    gradient: 'from-blue-500',
    target_route: '/tagihan',
  });
  assert.equal(banner.to, '/tagihan');

  const faq = mapFaq({ id: 'f1', code: 'faq-1', question: 'Q?', answer: 'A', steps: ['1'] });
  assert.equal(faq.id, 'faq-1');
  assert.deepEqual(faq.steps, ['1']);

  const period = mapRetributionPeriod({
    period_key: 'current',
    label: 'November 2025',
    kebersihan: 50000,
    keamanan: 30000,
    harian: 15000,
    admin_fee: 2500,
    late_fee: 0,
  });
  assert.equal(period.adminFee, 2500);

  const notif = mapNotification({
    id: 'n1',
    title: 'Ok',
    detail: 'Sip',
    badge: 'BERHASIL',
    type: 'success',
    is_read: false,
    target_route: '/history/R1',
    created_at: new Date().toISOString(),
  });
  assert.equal(notif.isRead, false);
  assert.equal(notif.targetRoute, '/history/R1');
});
