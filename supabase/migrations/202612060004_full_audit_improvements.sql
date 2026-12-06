-- ============================================================================
-- PASCER_REACT Audit Improvements: Roles, PIN Enforcement, Gateway Pending Flow,
-- Kios POS Recording, Notification Preferences, & Admin RPCs
-- ============================================================================

-- 1. Profiles role column (merchant | admin) + admin helper
alter table public.profiles
  add column if not exists role text not null default 'merchant';

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'profiles_role_check'
  ) then
    alter table public.profiles
      add constraint profiles_role_check
      check (role in ('merchant', 'admin'));
  end if;
end $$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles where id = auth.uid() and role = 'admin'
  );
$$;

grant execute on function public.is_admin() to authenticated;

-- 2. Gateway columns on transactions
alter table public.transactions
  add column if not exists payment_ref text,
  add column if not exists expires_at timestamptz;

-- 3. Update handle_new_user & ensure_merchant_seed (assign admin role for 000000000001)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_phone text := coalesce(new.phone, new.raw_user_meta_data->>'phone');
  v_role text := case when v_phone = '000000000001' then 'admin' else 'merchant' end;
begin
  insert into public.profiles (id, name, phone, nik, address, saldo, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', case when v_role = 'admin' then 'Pengelola Pasar' else 'Pedagang Demo' end),
    v_phone,
    '0000000000000000',
    'Alamat Demo, Pasar Cerdas',
    534000,
    v_role
  )
  on conflict (id) do nothing;

  perform public.seed_merchant_demo_data(new.id);
  return new;
end;
$$;

create or replace function public.ensure_merchant_seed()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_user record;
  v_phone text;
  v_role text;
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

  v_phone := coalesce(v_user.phone, v_user.raw_user_meta_data->>'phone');
  v_role := case when v_phone = '000000000001' then 'admin' else 'merchant' end;

  insert into public.profiles (id, name, phone, nik, address, saldo, role)
  values (
    v_uid,
    coalesce(v_user.raw_user_meta_data->>'name', case when v_role = 'admin' then 'Pengelola Pasar' else 'Pedagang Demo' end),
    v_phone,
    '0000000000000000',
    'Alamat Demo, Pasar Cerdas',
    534000,
    v_role
  )
  on conflict (id) do nothing;

  perform public.seed_merchant_demo_data(v_uid);
end;
$$;

-- 4. Drop old RPC signatures before replacing with PIN + Gateway support
drop function if exists public.process_top_up(numeric, text);
drop function if exists public.process_retribution_payment(
  uuid, text, numeric, numeric, numeric, numeric, numeric, text
);

-- 5. process_top_up with PIN check, notif_payment_enabled respect, and pending gateway option
create or replace function public.process_top_up(
  p_amount numeric,
  p_method text default 'Transfer Bank',
  p_pin text default null,
  p_instant boolean default true
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_profile public.profiles;
  v_kios_id uuid;
  v_new_saldo numeric;
  v_trx_code text;
  v_invoice_id text;
  v_payment_ref text;
  v_status text;
  v_trx public.transactions;
begin
  if v_uid is null then
    raise exception 'Unauthorized';
  end if;

  if p_amount is null or p_amount <= 0 then
    raise exception 'Nominal top up harus lebih dari 0';
  end if;

  select * into v_profile from public.profiles where id = v_uid for update;
  if v_profile.id is null then
    raise exception 'Profil pengguna tidak ditemukan';
  end if;

  if v_profile.transaction_pin <> coalesce(p_pin, '') then
    raise exception 'PIN transaksi tidak valid.';
  end if;

  select id into v_kios_id from public.kios where owner_id = v_uid limit 1;
  v_trx_code := 'L' || to_char(clock_timestamp(), 'YYMMDDHH24MISSMS');
  v_invoice_id := 'TOP/' || to_char(now(), 'YYYY') || '/' || v_trx_code;

  if p_instant then
    update public.profiles
    set saldo = saldo + p_amount
    where id = v_uid
    returning saldo into v_new_saldo;
    v_status := 'success';
    v_payment_ref := null;
  else
    v_new_saldo := v_profile.saldo;
    v_status := 'pending';
    v_payment_ref := case
      when p_method ilike '%qris%' then 'QRIS-PASCER-' || v_trx_code
      else '8890' || right(regexp_replace(coalesce(v_profile.phone, '000000000000'), '\D', '', 'g'), 8)
    end;
  end if;

  insert into public.transactions (
    owner_id, kios_id, trx_code, invoice_id, type, category, direction,
    method, amount, fee, status, icon, source, payment_ref, expires_at, occurred_at
  ) values (
    v_uid, v_kios_id, v_trx_code, v_invoice_id, 'Top Up Saldo', 'Top Up', 'income',
    p_method, p_amount, 1500, v_status, 'wallet', 'topup', v_payment_ref,
    case when v_status = 'pending' then now() + interval '15 minutes' else null end,
    now()
  )
  returning * into v_trx;

  if v_status = 'success' and v_profile.notif_payment_enabled then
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
  end if;

  return jsonb_build_object(
    'saldo', v_new_saldo,
    'transaction', to_jsonb(v_trx)
  );
end;
$$;

-- 6. process_retribution_payment with PIN check, notif_payment_enabled respect, and pending gateway option
create or replace function public.process_retribution_payment(
  p_bill_id uuid default null,
  p_period_label text default 'November 2025',
  p_kebersihan numeric default 50000,
  p_keamanan numeric default 30000,
  p_harian numeric default 15000,
  p_admin_fee numeric default 2500,
  p_late_fee numeric default 0,
  p_method text default 'QRIS',
  p_pin text default null,
  p_instant boolean default true
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_profile public.profiles;
  v_kios public.kios;
  v_bill public.bills;
  v_saldo numeric;
  v_amount_base numeric := coalesce(p_kebersihan, 0) + coalesce(p_keamanan, 0) + coalesce(p_harian, 0) + coalesce(p_late_fee, 0);
  v_total numeric := v_amount_base + coalesce(p_admin_fee, 0);
  v_trx_code text;
  v_invoice_id text;
  v_payment_ref text;
  v_status text;
  v_trx public.transactions;
begin
  if v_uid is null then
    raise exception 'Unauthorized';
  end if;

  select * into v_profile from public.profiles where id = v_uid for update;
  if v_profile.id is null then
    raise exception 'Profil pengguna tidak ditemukan';
  end if;

  if v_profile.transaction_pin <> coalesce(p_pin, '') then
    raise exception 'PIN transaksi tidak valid.';
  end if;

  v_saldo := v_profile.saldo;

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

  select * into v_kios from public.kios where owner_id = v_uid limit 1;
  v_trx_code := 'R' || to_char(clock_timestamp(), 'YYMMDDHH24MISSMS');
  v_invoice_id := 'INV/' || to_char(now(), 'YYYY') || '/' || v_trx_code;

  if p_method = 'Saldo Retribusi' or p_instant then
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

    v_status := 'success';
    v_payment_ref := null;
  else
    v_status := 'pending';
    v_payment_ref := case
      when p_method = 'QRIS' then 'QRIS-PASCER-' || v_trx_code
      when p_method = 'Bank BJB' then '1100' || right(regexp_replace(coalesce(v_profile.phone, '000000000000'), '\D', '', 'g'), 10)
      else '9001' || right(regexp_replace(coalesce(v_profile.phone, '000000000000'), '\D', '', 'g'), 10)
    end;
  end if;

  insert into public.transactions (
    owner_id, kios_id, bill_id, trx_code, invoice_id, type, category, direction,
    method, amount, fee, status, icon, source, payment_ref, expires_at, occurred_at
  ) values (
    v_uid, v_kios.id, p_bill_id, v_trx_code, v_invoice_id,
    'Retribusi ' || p_period_label, 'Retribusi', 'expense',
    p_method, v_amount_base, coalesce(p_admin_fee, 0), v_status, 'receipt', 'retribution', v_payment_ref,
    case when v_status = 'pending' then now() + interval '15 minutes' else null end,
    now()
  )
  returning * into v_trx;

  if v_status = 'success' and v_profile.notif_payment_enabled then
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
  end if;

  return jsonb_build_object(
    'saldo', v_saldo,
    'transaction', to_jsonb(v_trx)
  );
end;
$$;

-- 7. Confirm / Cancel pending gateway transaction RPCs
create or replace function public.confirm_pending_transaction(p_transaction_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_profile public.profiles;
  v_trx public.transactions;
  v_kios public.kios;
  v_new_saldo numeric;
begin
  if v_uid is null then
    raise exception 'Unauthorized';
  end if;

  select * into v_trx
  from public.transactions
  where id = p_transaction_id and owner_id = v_uid
  for update;

  if v_trx.id is null then
    raise exception 'Transaksi tidak ditemukan.';
  end if;

  if v_trx.status <> 'pending' then
    raise exception 'Transaksi tidak berstatus menunggu pembayaran.';
  end if;

  select * into v_profile from public.profiles where id = v_uid for update;
  v_new_saldo := v_profile.saldo;

  if v_trx.category = 'Top Up' then
    update public.profiles
    set saldo = saldo + v_trx.amount
    where id = v_uid
    returning saldo into v_new_saldo;
  elsif v_trx.bill_id is not null then
    update public.bills
    set status = 'paid', paid_at = now()
    where id = v_trx.bill_id and owner_id = v_uid and status <> 'paid';
  end if;

  update public.transactions
  set status = 'success', occurred_at = now()
  where id = v_trx.id
  returning * into v_trx;

  if v_profile.notif_payment_enabled then
    select * into v_kios from public.kios where id = v_trx.kios_id limit 1;
    insert into public.notifications (
      owner_id, title, detail, badge, type, is_read, target_route
    ) values (
      v_uid,
      case when v_trx.category = 'Top Up' then 'Top Up Saldo Berhasil' else 'Pembayaran Retribusi Berhasil' end,
      'Baru saja • ' || v_trx.type || ' sebesar Rp ' || to_char(v_trx.amount + v_trx.fee, 'FM999G999G999') || ' via ' || v_trx.method,
      'BERHASIL',
      'success',
      false,
      '/history/' || v_trx.trx_code
    );
  end if;

  return jsonb_build_object(
    'saldo', v_new_saldo,
    'transaction', to_jsonb(v_trx)
  );
end;
$$;

create or replace function public.cancel_pending_transaction(p_transaction_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_trx public.transactions;
begin
  if v_uid is null then
    raise exception 'Unauthorized';
  end if;

  update public.transactions
  set status = 'failed'
  where id = p_transaction_id and owner_id = v_uid and status = 'pending'
  returning * into v_trx;

  if v_trx.id is null then
    raise exception 'Transaksi pending tidak ditemukan.';
  end if;

  return to_jsonb(v_trx);
end;
$$;

-- 8. Record Kios POS transaction RPC
create or replace function public.record_kios_transaction(
  p_kios_id uuid,
  p_type text,
  p_direction text,
  p_method text,
  p_amount numeric
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_kios public.kios;
  v_trx_code text;
  v_invoice_id text;
  v_trx public.transactions;
begin
  if v_uid is null then
    raise exception 'Unauthorized';
  end if;

  if p_direction not in ('income', 'expense') then
    raise exception 'Arah transaksi harus income atau expense.';
  end if;

  if p_amount is null or p_amount <= 0 then
    raise exception 'Nominal transaksi harus lebih dari 0.';
  end if;

  select * into v_kios
  from public.kios
  where id = p_kios_id and owner_id = v_uid;

  if v_kios.id is null then
    raise exception 'Kios tidak ditemukan.';
  end if;

  v_trx_code := 'K' || to_char(clock_timestamp(), 'YYMMDDHH24MISSMS');
  v_invoice_id := 'POS/' || to_char(now(), 'YYYY') || '/' || v_trx_code;

  insert into public.transactions (
    owner_id, kios_id, trx_code, invoice_id, type, category, direction,
    method, amount, fee, status, icon, source, occurred_at
  ) values (
    v_uid, v_kios.id, v_trx_code, v_invoice_id,
    trim(coalesce(nullif(p_type, ''), case when p_direction = 'income' then 'Penjualan Kios' else 'Pengeluaran Kios' end)),
    'Lainnya', p_direction, coalesce(nullif(p_method, ''), 'Tunai'),
    p_amount, 0, 'success',
    case when p_direction = 'income' then 'plus' else 'minus' end,
    'kios', now()
  )
  returning * into v_trx;

  return to_jsonb(v_trx);
end;
$$;

-- 9. Admin RLS policies & RPCs
drop policy if exists "announcements_admin_all" on public.announcements;
create policy "announcements_admin_all"
  on public.announcements for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "banners_admin_all" on public.banners;
create policy "banners_admin_all"
  on public.banners for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "faqs_admin_all" on public.faqs;
create policy "faqs_admin_all"
  on public.faqs for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "retribution_periods_admin_all" on public.retribution_periods;
create policy "retribution_periods_admin_all"
  on public.retribution_periods for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create or replace function public.admin_market_summary()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_total_kios int;
  v_unpaid_count int;
  v_unpaid_amount numeric;
  v_paid_amount numeric;
  v_kios_list jsonb;
begin
  if not public.is_admin() then
    raise exception 'Akses ditolak: khusus pengelola pasar (admin).';
  end if;

  select count(*) into v_total_kios from public.kios;
  select count(*), coalesce(sum(amount), 0)
  into v_unpaid_count, v_unpaid_amount
  from public.bills
  where status <> 'paid';

  select coalesce(sum(amount + fee), 0)
  into v_paid_amount
  from public.transactions
  where category = 'Retribusi' and status = 'success';

  select coalesce(jsonb_agg(jsonb_build_object(
    'id', k.id,
    'ownerId', k.owner_id,
    'namaKios', k.nama_kios,
    'idLapak', k.id_lapak,
    'lokasi', k.lokasi,
    'status', k.status,
    'ownerName', p.name
  ) order by k.created_at desc), '[]'::jsonb)
  into v_kios_list
  from public.kios k
  join public.profiles p on p.id = k.owner_id;

  return jsonb_build_object(
    'totalKios', v_total_kios,
    'unpaidBillsCount', v_unpaid_count,
    'unpaidBillsAmount', v_unpaid_amount,
    'paidRetributionAmount', v_paid_amount,
    'kiosList', v_kios_list
  );
end;
$$;

create or replace function public.admin_generate_bill(
  p_kios_id uuid,
  p_period_label text,
  p_period_key text default 'current',
  p_due_label text default 'Batas Bayar: Akhir Bulan',
  p_kebersihan numeric default 50000,
  p_keamanan numeric default 30000,
  p_harian numeric default 15000,
  p_admin_fee numeric default 2500,
  p_late_fee numeric default 0
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_kios public.kios;
  v_bill_code text;
  v_bill public.bills;
begin
  if not public.is_admin() then
    raise exception 'Akses ditolak: khusus pengelola pasar (admin).';
  end if;

  select * into v_kios from public.kios where id = p_kios_id;
  if v_kios.id is null then
    raise exception 'Kios tidak ditemukan.';
  end if;

  v_bill_code := 'T' || to_char(clock_timestamp(), 'YYMMDDHH24MISSMS');

  insert into public.bills (
    owner_id, kios_id, bill_code, title, period_label, period_key,
    due_date, due_label, status, kebersihan, keamanan, harian, admin_fee, late_fee
  ) values (
    v_kios.owner_id, v_kios.id, v_bill_code, 'Retribusi Bulanan',
    p_period_label, p_period_key, current_date + 14, p_due_label,
    case when coalesce(p_late_fee, 0) > 0 then 'danger' else 'warning' end,
    p_kebersihan, p_keamanan, p_harian, p_admin_fee, p_late_fee
  )
  returning * into v_bill;

  insert into public.notifications (
    owner_id, title, detail, badge, type, is_read, target_route
  ) values (
    v_kios.owner_id,
    'Tagihan Retribusi Baru',
    'Baru saja • Tagihan ' || p_period_label || ' untuk ' || v_kios.id_lapak || ' sebesar Rp ' || to_char(v_bill.amount, 'FM999G999G999'),
    'TAGIHAN',
    'warning',
    false,
    '/tagihan'
  );

  return to_jsonb(v_bill);
end;
$$;

-- 10. Grants for new & updated functions and admin content writes
grant insert, update, delete on public.announcements, public.banners, public.faqs, public.retribution_periods to authenticated;

grant execute on function public.process_top_up(numeric, text, text, boolean) to authenticated;
grant execute on function public.process_retribution_payment(
  uuid, text, numeric, numeric, numeric, numeric, numeric, text, text, boolean
) to authenticated;
grant execute on function public.confirm_pending_transaction(uuid) to authenticated;
grant execute on function public.cancel_pending_transaction(uuid) to authenticated;
grant execute on function public.record_kios_transaction(uuid, text, text, text, numeric) to authenticated;
grant execute on function public.admin_market_summary() to authenticated;
grant execute on function public.admin_generate_bill(
  uuid, text, text, text, numeric, numeric, numeric, numeric, numeric
) to authenticated;
