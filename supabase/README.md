# Setup Database Supabase — Pasar Cerdas (`PASCER_REACT`)

Proyek ini sudah dilengkapi skema PostgreSQL, Row Level Security (RLS), fungsi RPC atomik, trigger auto-seed user baru, dan integrasi `@supabase/supabase-js`.

## Struktur Tabel
- **`profiles`**: Data pemilik/pedagang (`id`, `name`, `phone`, `nik`, `address`, `saldo`, `notif_payment_enabled`).
- **`kios`**: Data lapak/kios (`nama_kios`, `id_lapak`, `lokasi`, `pasar`, `jenis_dagangan`, `nomor_kontak`, `jam_operasional`, `deskripsi`, `status`, `photo_url`).
- **`bills`**: Daftar tagihan retribusi (`bill_code`, `period_label`, `period_key`, `due_label`, `status`, komponen biaya, dan kolom generated `amount`).
- **`transactions`**: Riwayat transaksi retribusi, top up saldo, dan penjualan kios (`trx_code`, `invoice_id`, `category`, `direction`, `method`, `amount`, `fee`, `status`).
- **`notifications`**: Notifikasi pedagang (`title`, `detail`, `badge`, `type`, `is_read`, `target_route`).
- **`announcements`**, **`banners`**, **`faqs`**: Konten publik pasar untuk Beranda dan Panduan.
- **Storage Bucket**: `kios-photos` untuk unggah foto kios.
- **RPC Functions**:
  - `process_top_up(p_amount, p_method)`
  - `process_retribution_payment(p_bill_id, p_period_label, ...)`

## Langkah Setup di Dashboard Supabase

1. Buat project baru di [Supabase Dashboard](https://supabase.com/dashboard).
2. Buka **SQL Editor** → jalankan isi file:
   - `supabase/migrations/202612060001_init_pascer_schema.sql`
   - `supabase/seed.sql`
3. Buka **Project Settings → API**, salin:
   - `Project URL`
   - `anon public key`
4. Buat file `.env` di folder `PASCER_REACT` (salin dari `.env.example`):
   ```env
   VITE_SUPABASE_URL=https://xxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJ...
   ```
5. Di **Authentication → Providers → Email**, pastikan **Email** aktif (untuk mode dev/Tugas Besar, matikan *Confirm email* jika ingin login langsung tanpa verifikasi email).
   - Login nomor HP pada aplikasi (`000000000000` + kata sandi `admin`) dipetakan otomatis ke email `000000000000@pascer.local` saat terhubung ke Supabase, dan saat user baru dibuat pertama kali trigger `on_auth_user_created` otomatis mengisi data profil, kios, tagihan, riwayat, dan notifikasi awal.
   - Jika `.env` belum diisi, aplikasi otomatis berjalan dalam **Mode Demo Lokal** menggunakan `localStorage`.
