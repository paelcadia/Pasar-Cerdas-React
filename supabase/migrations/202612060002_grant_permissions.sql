-- ============================================================================
-- Grant Schema, Table, and RPC Execute Permissions for anon & authenticated
-- ============================================================================

grant usage on schema public to anon, authenticated;

grant select on public.announcements, public.banners, public.faqs to anon, authenticated;

grant select, insert, update on public.profiles to authenticated;
grant select, insert, update on public.kios to authenticated;
grant select on public.bills to authenticated;
grant select on public.transactions to authenticated;
grant select, update on public.notifications to authenticated;

grant execute on function public.process_top_up(numeric, text) to authenticated;
grant execute on function public.process_retribution_payment(
  uuid, text, numeric, numeric, numeric, numeric, numeric, text
) to authenticated;
