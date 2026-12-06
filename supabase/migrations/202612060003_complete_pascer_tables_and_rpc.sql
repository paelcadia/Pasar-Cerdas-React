-- ============================================================================
-- Complete Pasar Cerdas Supabase Tables, Columns, Guards, & RPCs
-- ============================================================================

-- 1. Add transaction_pin column to profiles (default 123456 for demo accounts)
alter table public.profiles
  add column if not exists transaction_pin text not null default '123456';

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'profiles_transaction_pin_check'
  ) then
    alter table public.profiles
      add constraint profiles_transaction_pin_check
      check (transaction_pin ~ '^[0-9]{6}$');
  end if;
end $$;

-- 2. Table: retribution_periods (Tarif / Periode Retribusi Publik)
create table if not exists public.retribution_periods (
  id uuid primary key default gen_random_uuid(),
  period_key text unique not null,
  label text not null,
  kebersihan numeric(12, 2) not null default 50000 check (kebersihan >= 0),
  keamanan numeric(12, 2) not null default 30000 check (keamanan >= 0),
  harian numeric(12, 2) not null default 15000 check (harian >= 0),
  admin_fee numeric(12, 2) not null default 2500 check (admin_fee >= 0),
  late_fee numeric(12, 2) not null default 0 check (late_fee >= 0),
  sort_order int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.retribution_periods enable row level security;

drop policy if exists "retribution_periods_select_all" on public.retribution_periods;
create policy "retribution_periods_select_all"
  on public.retribution_periods for select
  using (is_active = true);

grant select on public.retribution_periods to anon, authenticated;

insert into public.retribution_periods (
  period_key, label, kebersihan, keamanan, harian, admin_fee, late_fee, sort_order, is_active
) values
  ('current', 'November 2025', 50000, 30000, 15000, 2500, 0, 1, true),
  ('previous', 'Oktober 2025', 50000, 30000, 15000, 2500, 0, 2, true),
  ('late', 'September 2025 (Lewat Jatuh Tempo)', 50000, 30000, 15000, 2500, 10000, 3, true)
on conflict (period_key) do nothing;

-- 3. RPC: Ensure merchant profile & demo seed exist for authenticated user
create or replace function public.ensure_merchant_seed()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_user record;
begin
  if v_uid is null then
    raise exception 'Unauthorized';
  end if;

  select id, phone, raw_user_meta_data
  into v_user
  from auth.users
  where id = v_uid;

  if v_user.id is null then
    raise exception 'User tidak ditemukan';
  end if;

  insert into public.profiles (id, name, phone, nik, address, saldo)
  values (
    v_uid,
    coalesce(v_user.raw_user_meta_data->>'name', 'Pedagang Demo'),
    coalesce(v_user.phone, v_user.raw_user_meta_data->>'phone'),
    '0000000000000000',
    'Alamat Demo, Pasar Cerdas',
    534000
  )
  on conflict (id) do nothing;

  perform public.seed_merchant_demo_data(v_uid);
end;
$$;

grant execute on function public.ensure_merchant_seed() to authenticated;

-- 4. RPC: Change Transaction PIN
create or replace function public.change_transaction_pin(
  p_old_pin text,
  p_new_pin text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_current_pin text;
begin
  if v_uid is null then
    raise exception 'Unauthorized';
  end if;

  if p_new_pin is null or p_new_pin !~ '^[0-9]{6}$' then
    raise exception 'PIN baru harus terdiri dari 6 digit angka.';
  end if;

  select transaction_pin into v_current_pin
  from public.profiles
  where id = v_uid
  for update;

  if v_current_pin is null then
    raise exception 'Profil pengguna tidak ditemukan.';
  end if;

  if coalesce(p_old_pin, '') <> v_current_pin then
    raise exception 'PIN lama tidak sesuai.';
  end if;

  update public.profiles
  set transaction_pin = p_new_pin
  where id = v_uid;
end;
$$;

grant execute on function public.change_transaction_pin(text, text) to authenticated;

-- 5. Guard process_retribution_payment against double-paying an already paid bill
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
  v_bill public.bills;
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

  if p_bill_id is not null then
    select * into v_bill
    from public.bills
    where id = p_bill_id and owner_id = v_uid
    for update;

    if v_bill.id is null then
      raise exception 'Tagihan tidak ditemukan.';
    end if;

    if v_bill.status = 'paid' then
      raise exception 'Tagihan ini sudah dibayar sebelumnya.';
    end if;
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

-- 6. Storage delete policy for kios-photos
drop policy if exists "kios_photos_owner_delete" on storage.objects;
create policy "kios_photos_owner_delete"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'kios-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
