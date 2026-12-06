-- ============================================================================
-- Pasar Cerdas (PASCER_REACT) - Supabase Database Schema, RLS, RPC & Storage
-- ============================================================================

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. Helper Trigger Function: Auto-update updated_at
-- ----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 2. Table: profiles (Data Pedagang / Pemilik Akun)
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null default 'Pedagang Demo',
  phone text unique,
  nik text,
  address text,
  saldo numeric(14, 2) not null default 534000 check (saldo >= 0),
  notif_payment_enabled boolean not null default true,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 3. Table: kios (Data Lapak / Kios Milik Pedagang)
-- ----------------------------------------------------------------------------
create table if not exists public.kios (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  nama_kios text not null,
  id_lapak text not null,
  lokasi text not null,
  pasar text not null default 'Pasar Induk Soreang',
  jenis_dagangan text not null default 'Sembako & Kebutuhan Dapur',
  nomor_kontak text not null,
  jam_operasional text not null default '0800-1700',
  deskripsi text,
  status text not null default 'Aktif' check (status in ('Aktif', 'Nonaktif', 'Ditangguhkan')),
  photo_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, id_lapak)
);

create index if not exists idx_kios_owner_id on public.kios(owner_id);

drop trigger if exists trg_kios_updated_at on public.kios;
create trigger trg_kios_updated_at
before update on public.kios
for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 4. Table: bills (Tagihan Retribusi Kios)
-- ----------------------------------------------------------------------------
create table if not exists public.bills (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  kios_id uuid not null references public.kios(id) on delete cascade,
  bill_code text not null,
  title text not null default 'Retribusi Bulanan',
  period_label text not null,
  period_key text not null check (period_key in ('current', 'previous', 'late')),
  due_date date,
  due_label text not null,
  status text not null default 'warning' check (status in ('danger', 'warning', 'paid')),
  kebersihan numeric(12, 2) not null default 50000 check (kebersihan >= 0),
  keamanan numeric(12, 2) not null default 30000 check (keamanan >= 0),
  harian numeric(12, 2) not null default 15000 check (harian >= 0),
  admin_fee numeric(12, 2) not null default 2500 check (admin_fee >= 0),
  late_fee numeric(12, 2) not null default 0 check (late_fee >= 0),
  amount numeric(12, 2) generated always as (
    kebersihan + keamanan + harian + admin_fee + late_fee
  ) stored,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  unique (owner_id, bill_code)
);

create index if not exists idx_bills_owner_status on public.bills(owner_id, status);

-- ----------------------------------------------------------------------------
-- 5. Table: transactions (Riwayat Transaksi & Struk)
-- ----------------------------------------------------------------------------
create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  kios_id uuid references public.kios(id) on delete set null,
  bill_id uuid references public.bills(id) on delete set null,
  trx_code text not null,
  invoice_id text not null,
  type text not null,
  category text not null check (category in ('Retribusi', 'Top Up', 'Lainnya')),
  direction text not null check (direction in ('income', 'expense')),
  method text not null,
  amount numeric(14, 2) not null check (amount >= 0),
  fee numeric(12, 2) not null default 0 check (fee >= 0),
  status text not null default 'success' check (status in ('success', 'failed', 'pending')),
  icon text not null default 'receipt',
  source text not null default 'retribution',
  occurred_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (owner_id, trx_code),
  unique (owner_id, invoice_id)
);

create index if not exists idx_transactions_owner_occurred
  on public.transactions(owner_id, occurred_at desc);

-- ----------------------------------------------------------------------------
-- 6. Table: notifications (Notifikasi Pedagang)
-- ----------------------------------------------------------------------------
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  detail text not null,
  badge text not null,
  type text not null check (type in ('success', 'warning', 'info', 'danger')),
  is_read boolean not null default false,
  target_route text,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_owner_created
  on public.notifications(owner_id, created_at desc);

-- ----------------------------------------------------------------------------
-- 7. Tables: announcements, banners, faqs (Konten Publik Pasar)
-- ----------------------------------------------------------------------------
create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  subtitle text not null,
  detail text not null,
  tone text not null default 'blue' check (tone in ('blue', 'orange', 'green')),
  is_active boolean not null default true,
  published_at timestamptz not null default now()
);

create table if not exists public.banners (
  id uuid primary key default gen_random_uuid(),
  tag text not null,
  title text not null,
  cta text not null,
  gradient text not null,
  target_route text not null,
  sort_order int not null default 0,
  is_active boolean not null default true
);

create table if not exists public.faqs (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  question text not null,
  answer text not null,
  steps jsonb not null default '[]'::jsonb,
  sort_order int not null default 0
);

-- ----------------------------------------------------------------------------
-- 8. Row Level Security (RLS)
-- ----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.kios enable row level security;
alter table public.bills enable row level security;
alter table public.transactions enable row level security;
alter table public.notifications enable row level security;
alter table public.announcements enable row level security;
alter table public.banners enable row level security;
alter table public.faqs enable row level security;

-- profiles policies
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles for select
  using (auth.uid() = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert
  with check (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- kios policies
drop policy if exists "kios_select_own" on public.kios;
create policy "kios_select_own"
  on public.kios for select
  using (auth.uid() = owner_id);

drop policy if exists "kios_insert_own" on public.kios;
create policy "kios_insert_own"
  on public.kios for insert
  with check (auth.uid() = owner_id);

drop policy if exists "kios_update_own" on public.kios;
create policy "kios_update_own"
  on public.kios for update
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

-- bills policies
drop policy if exists "bills_select_own" on public.bills;
create policy "bills_select_own"
  on public.bills for select
  using (auth.uid() = owner_id);

-- transactions policies
drop policy if exists "transactions_select_own" on public.transactions;
create policy "transactions_select_own"
  on public.transactions for select
  using (auth.uid() = owner_id);

-- notifications policies
drop policy if exists "notifications_select_own" on public.notifications;
create policy "notifications_select_own"
  on public.notifications for select
  using (auth.uid() = owner_id);

drop policy if exists "notifications_update_own" on public.notifications;
create policy "notifications_update_own"
  on public.notifications for update
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

-- public content read policies
drop policy if exists "announcements_select_all" on public.announcements;
create policy "announcements_select_all"
  on public.announcements for select
  using (is_active = true);

drop policy if exists "banners_select_all" on public.banners;
create policy "banners_select_all"
  on public.banners for select
  using (is_active = true);

drop policy if exists "faqs_select_all" on public.faqs;
create policy "faqs_select_all"
  on public.faqs for select
  using (true);

-- ----------------------------------------------------------------------------
-- 9. Seed Helper & Auto-Profile Trigger on Signup
-- ----------------------------------------------------------------------------
create or replace function public.seed_merchant_demo_data(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_kios_id uuid;
begin
  select id into v_kios_id from public.kios where owner_id = p_user_id limit 1;

  if v_kios_id is null then
    insert into public.kios (
      owner_id, nama_kios, id_lapak, lokasi, pasar,
      jenis_dagangan, nomor_kontak, jam_operasional, deskripsi, status
    ) values (
      p_user_id,
      'Kios Demo',
      'L-B23 / 001',
      'Blok B, Lantai 2',
      'Pasar Induk Soreang',
      'Sembako & Kebutuhan Dapur',
      '000000000002',
      '0800-1700',
      'Menjual beras, minyak, gula, dan kebutuhan dapur lainnya. Harga bersaing dan terjamin kualitasnya!',
      'Aktif'
    )
    returning id into v_kios_id;
  end if;

  if not exists (select 1 from public.bills where owner_id = p_user_id) then
    insert into public.bills (
      owner_id, kios_id, bill_code, title, period_label, period_key,
      due_date, due_label, status, kebersihan, keamanan, harian, admin_fee, late_fee
    ) values
      (p_user_id, v_kios_id, 'T202506', 'Retribusi Bulanan', 'Juni 2025', 'late',
       '2025-06-25', 'Jatuh Tempo (3 Hari Lalu)', 'danger', 50000, 30000, 12500, 2500, 10000),
      (p_user_id, v_kios_id, 'T202507', 'Retribusi Bulanan', 'Juli 2025', 'previous',
       '2025-07-25', 'Batas Bayar: 25 Juli 2025', 'warning', 50000, 30000, 17500, 2500, 0),
      (p_user_id, v_kios_id, 'T202508', 'Retribusi Bulanan', 'Agustus 2025', 'current',
       '2025-08-25', 'Batas Bayar: 25 Agustus 2025', 'warning', 50000, 30000, 12500, 2500, 0);
  end if;

  if not exists (select 1 from public.transactions where owner_id = p_user_id) then
    insert into public.transactions (
      owner_id, kios_id, trx_code, invoice_id, type, category, direction,
      method, amount, fee, status, icon, source, occurred_at
    ) values
      (p_user_id, v_kios_id, 'R001', 'INV/20251125/R001', 'Retribusi Kebersihan', 'Retribusi', 'expense',
       'QRIS', 50000, 0, 'success', 'trash', 'retribution', now() - interval '2 hours'),
      (p_user_id, v_kios_id, 'R002', 'INV/20251112/R002', 'Retribusi Keamanan', 'Retribusi', 'expense',
       'Saldo', 30000, 0, 'failed', 'shield', 'retribution', now() - interval '4 hours'),
      (p_user_id, v_kios_id, 'L001', 'TOP/20251120/L001', 'Top Up Saldo', 'Top Up', 'income',
       'Transfer', 500000, 1500, 'success', 'wallet', 'topup', now() - interval '1 day'),
      (p_user_id, v_kios_id, 'H202505', 'INV/20250520/H202505', 'Retribusi Mei 2025', 'Retribusi', 'expense',
       'QRIS', 100000, 2500, 'success', 'receipt', 'bill', now() - interval '10 days'),
      (p_user_id, v_kios_id, 'H202504', 'INV/20250418/H202504', 'Retribusi April 2025', 'Retribusi', 'expense',
       'VA Bank', 100000, 0, 'success', 'receipt', 'bill', now() - interval '40 days'),
      (p_user_id, v_kios_id, 'K001', 'POS/20251206/K001', 'Penjualan - QRIS', 'Lainnya', 'income',
       'QRIS', 150000, 0, 'success', 'plus', 'kios', now() - interval '1 hour'),
      (p_user_id, v_kios_id, 'K002', 'INV/20251205/K002', 'Bayar Retribusi Bulanan', 'Retribusi', 'expense',
       'Saldo', 250000, 0, 'success', 'minus', 'kios', now() - interval '1 day 2 hours'),
      (p_user_id, v_kios_id, 'K003', 'POS/20251205/K003', 'Penjualan - Tunai', 'Lainnya', 'income',
       'Tunai', 85000, 0, 'success', 'plus', 'kios', now() - interval '1 day 4 hours');
  end if;

  if not exists (select 1 from public.notifications where owner_id = p_user_id) then
    insert into public.notifications (
      owner_id, title, detail, badge, type, is_read, target_route, created_at
    ) values
      (p_user_id, 'Pembayaran Retribusi Berhasil',
       '10m yang lalu • Lapak L-B23 / 001 sebesar Rp 150.000',
       'BERHASIL', 'success', false, '/history/R001', now() - interval '10 minutes'),
      (p_user_id, 'Peringatan Jatuh Tempo',
       '3j yang lalu • Retribusi bulan ini jatuh tempo dalam 2 hari.',
       'MENDESAK', 'warning', false, '/tagihan', now() - interval '3 hours'),
      (p_user_id, 'Pembaruan & Maintenance',
       'Kemarin, 14:30 WIB • Pemeliharaan sistem telah selesai.',
       'INFORMASI', 'info', true, '/guide', now() - interval '1 day'),
      (p_user_id, 'Pembayaran Gagal',
       'Kemarin, 09:15 WIB • Saldo tidak mencukupi, harap coba lagi.',
       'GAGAL', 'danger', true, '/history/R002', now() - interval '1 day 5 hours');
  end if;
end;
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, name, phone, nik, address, saldo)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', 'Pedagang Demo'),
    coalesce(new.phone, new.raw_user_meta_data->>'phone'),
    '0000000000000000',
    'Alamat Demo, Pasar Cerdas',
    534000
  )
  on conflict (id) do nothing;

  perform public.seed_merchant_demo_data(new.id);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- ----------------------------------------------------------------------------
-- 10. Atomic RPC Functions: Top Up & Pembayaran Retribusi
-- ----------------------------------------------------------------------------
create or replace function public.process_top_up(
  p_amount numeric,
  p_method text default 'Transfer Bank'
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_kios_id uuid;
  v_new_saldo numeric;
  v_trx_code text;
  v_invoice_id text;
  v_trx public.transactions;
begin
  if v_uid is null then
    raise exception 'Unauthorized';
  end if;

  if p_amount is null or p_amount <= 0 then
    raise exception 'Nominal top up harus lebih dari 0';
  end if;

  update public.profiles
  set saldo = saldo + p_amount
  where id = v_uid
  returning saldo into v_new_saldo;

  if v_new_saldo is null then
    raise exception 'Profil pengguna tidak ditemukan';
  end if;

  select id into v_kios_id from public.kios where owner_id = v_uid limit 1;
  v_trx_code := 'L' || to_char(clock_timestamp(), 'YYMMDDHH24MISSMS');
  v_invoice_id := 'TOP/' || to_char(now(), 'YYYY') || '/' || v_trx_code;

  insert into public.transactions (
    owner_id, kios_id, trx_code, invoice_id, type, category, direction,
    method, amount, fee, status, icon, source, occurred_at
  ) values (
    v_uid, v_kios_id, v_trx_code, v_invoice_id, 'Top Up Saldo', 'Top Up', 'income',
    p_method, p_amount, 1500, 'success', 'wallet', 'topup', now()
  )
  returning * into v_trx;

  insert into public.notifications (
    owner_id, title, detail, badge, type, is_read, target_route
  ) values (
    v_uid,
    'Top Up Saldo Berhasil',
    'Baru saja • Saldo bertambah Rp ' || to_char(p_amount, 'FM999G999G999') || ' via ' || p_method,
    'BERHASIL',
    'success',
    false,
    '/history/' || v_trx.trx_code
  );

  return jsonb_build_object(
    'saldo', v_new_saldo,
    'transaction', to_jsonb(v_trx)
  );
end;
$$;

create or replace function public.process_retribution_payment(
  p_bill_id uuid default null,
  p_period_label text default 'November 2025',
  p_kebersihan numeric default 50000,
  p_keamanan numeric default 30000,
  p_harian numeric default 15000,
  p_admin_fee numeric default 2500,
  p_late_fee numeric default 0,
  p_method text default 'QRIS'
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_kios public.kios;
  v_saldo numeric;
  v_amount_base numeric := coalesce(p_kebersihan, 0) + coalesce(p_keamanan, 0) + coalesce(p_harian, 0) + coalesce(p_late_fee, 0);
  v_total numeric := v_amount_base + coalesce(p_admin_fee, 0);
  v_trx_code text;
  v_invoice_id text;
  v_trx public.transactions;
begin
  if v_uid is null then
    raise exception 'Unauthorized';
  end if;

  select saldo into v_saldo from public.profiles where id = v_uid for update;
  if v_saldo is null then
    raise exception 'Profil pengguna tidak ditemukan';
  end if;

  if p_method = 'Saldo Retribusi' then
    if v_saldo < v_total then
      raise exception 'Saldo Retribusi tidak mencukupi untuk pembayaran ini.';
    end if;

    update public.profiles
    set saldo = saldo - v_total
    where id = v_uid
    returning saldo into v_saldo;
  end if;

  if p_bill_id is not null then
    update public.bills
    set status = 'paid', paid_at = now()
    where id = p_bill_id and owner_id = v_uid;
  end if;

  select * into v_kios from public.kios where owner_id = v_uid limit 1;
  v_trx_code := 'R' || to_char(clock_timestamp(), 'YYMMDDHH24MISSMS');
  v_invoice_id := 'INV/' || to_char(now(), 'YYYY') || '/' || v_trx_code;

  insert into public.transactions (
    owner_id, kios_id, bill_id, trx_code, invoice_id, type, category, direction,
    method, amount, fee, status, icon, source, occurred_at
  ) values (
    v_uid, v_kios.id, p_bill_id, v_trx_code, v_invoice_id,
    'Retribusi ' || p_period_label, 'Retribusi', 'expense',
    p_method, v_amount_base, coalesce(p_admin_fee, 0), 'success', 'receipt', 'retribution', now()
  )
  returning * into v_trx;

  insert into public.notifications (
    owner_id, title, detail, badge, type, is_read, target_route
  ) values (
    v_uid,
    'Pembayaran Retribusi Berhasil',
    'Baru saja • ' || coalesce(v_kios.id_lapak, 'Lapak') || ' (' || p_period_label || ') sebesar Rp ' || to_char(v_total, 'FM999G999G999'),
    'BERHASIL',
    'success',
    false,
    '/history/' || v_trx.trx_code
  );

  return jsonb_build_object(
    'saldo', v_saldo,
    'transaction', to_jsonb(v_trx)
  );
end;
$$;

-- ----------------------------------------------------------------------------
-- 11. Storage Bucket: kios-photos
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('kios-photos', 'kios-photos', true)
on conflict (id) do nothing;

drop policy if exists "kios_photos_public_read" on storage.objects;
create policy "kios_photos_public_read"
  on storage.objects for select
  using (bucket_id = 'kios-photos');

drop policy if exists "kios_photos_owner_insert" on storage.objects;
create policy "kios_photos_owner_insert"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'kios-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "kios_photos_owner_update" on storage.objects;
create policy "kios_photos_owner_update"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'kios-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
