-- ============================================================================
-- Pasar Cerdas (PASCER_REACT) - Initial Public Seed Data
-- ============================================================================

-- 1. Pengumuman Pasar
insert into public.announcements (title, subtitle, detail, tone, is_active)
select * from (
  values
    (
      'Jadwal Kebersihan Pasar',
      'Minggu ini, Blok A & B',
      'Pembersihan menyeluruh area selasar dan drainase Blok A & B akan dilaksanakan hari Minggu pukul 06:00 - 09:00 WIB. Mohon pedagang merapikan barang dagangan.',
      'blue',
      true
    ),
    (
      'Perubahan Tarif Parkir',
      'Efektif mulai 1 Desember',
      'Penyesuaian tarif parkir kendaraan niaga dan bongkar muat di area Pasar Induk Soreang berlaku efektif mulai tanggal 1 Desember sesuai Perda terbaru.',
      'orange',
      true
    ),
    (
      'Sosialisasi E-Retribusi',
      'Wajib hadir bagi pedagang',
      'Sosialisasi penggunaan QRIS dan pembayaran retribusi digital Pasar Cerdas bertempat di Aula Pengelola Pasar pukul 13:00 WIB.',
      'green',
      true
    )
) as v(title, subtitle, detail, tone, is_active)
where not exists (select 1 from public.announcements);

-- 2. Carousel Banners
insert into public.banners (tag, title, cta, gradient, target_route, sort_order, is_active)
select * from (
  values
    ('Tips', E'Cara Pakai QRIS\nAnti Ribet!', 'Lihat Panduan', 'from-blue-500 to-blue-600 shadow-blue-100', '/guide', 1, true),
    ('Promo', E'Bayar 5x Dapat\nPoin Dobel!', 'Cek Detail', 'from-orange-400 to-orange-500 shadow-orange-100', '/tagihan', 2, true),
    ('Event', E'Festival Pasar\nMinggu Ini', 'Lihat Lokasi', 'from-purple-500 to-purple-600 shadow-purple-100', '/kiosku', 3, true)
) as v(tag, title, cta, gradient, target_route, sort_order, is_active)
where not exists (select 1 from public.banners);

-- 3. FAQ Panduan
insert into public.faqs (code, question, answer, steps, sort_order)
values
  (
    'faq-1',
    '1. Apa itu retribusi?',
    'Retribusi adalah pungutan yang dikenakan kepada pengguna lapak/kios pasar sebagai biaya pelayanan dan pengelolaan fasilitas pasar. Pembayaran retribusi wajib dilakukan oleh setiap pedagang sesuai jadwal yang ditentukan.',
    '[]'::jsonb,
    1
  ),
  (
    'faq-2',
    '2. Bagaimana cara melakukan pembayaran retribusi?',
    'Anda dapat membayar retribusi melalui halaman utama (Dashboard), pilih menu "Bayar Retribusi". Kemudian, pilih periode pembayaran, dan metode pembayaran (QRIS, Virtual Account, atau Transfer Bank) yang tersedia. Kami menyediakan panduan langkah demi langkah di bawah ini:',
    '[
      "Akses Menu: Dari Beranda, ketuk ikon \"Bayar Retribusi\".",
      "Pilih Periode: Tentukan bulan atau periode pembayaran yang ingin Anda lunasi.",
      "Cek Tagihan: Pastikan total tagihan (termasuk denda jika ada) sudah benar.",
      "Metode Bayar: Pilih salah satu opsi pembayaran (misalnya, QRIS atau Bank Transfer).",
      "Konfirmasi: Lakukan konfirmasi dan lanjutkan ke proses pembayaran di aplikasi bank/dompet digital Anda."
    ]'::jsonb,
    2
  ),
  (
    'faq-3',
    '3. Apa yang terjadi jika saya terlambat membayar?',
    'Keterlambatan pembayaran dapat dikenakan denda sesuai dengan kebijakan pasar yang berlaku. Denda tersebut akan secara otomatis dihitung dan ditambahkan pada total tagihan Anda saat melakukan proses pembayaran.',
    '[]'::jsonb,
    3
  ),
  (
    'faq-4',
    '4. Transaksi pembayaran saya gagal, apa yang harus saya lakukan?',
    'Pastikan saldo akun Anda mencukupi dan koneksi internet stabil. Jika masalah berlanjut, hubungi kami melalui saluran bantuan cepat (WhatsApp) di atas, sertakan ID Transaksi jika ada.',
    '[]'::jsonb,
    4
  )
on conflict (code) do nothing;
