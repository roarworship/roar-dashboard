-- Explicit Data API grants (new Supabase projects don't grant these by default). RLS still decides which rows.
grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update, delete on all tables in schema public to authenticated, service_role;
revoke all on public.invites, public._migrations from authenticated;
grant execute on function public.is_admin() to authenticated, service_role;
