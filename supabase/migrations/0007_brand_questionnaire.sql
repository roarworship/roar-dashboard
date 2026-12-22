-- The Heart of ROAR: brand questionnaire. Answered without a login, so every write goes through
-- the server (service role). Admins can read; nobody else in the dashboard can.
create table if not exists public.brand_links (
  version text primary key check (version in ('leadership','team')),
  code text not null unique
);
create table if not exists public.brand_responses (
  id uuid primary key default gen_random_uuid(),
  version text not null references public.brand_links(version),
  name text not null check (length(name) between 1 and 80),
  token_hash text not null unique,
  answers jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  submitted_at timestamptz
);
-- Answers sent without a name. No person, version or time is kept, on purpose.
create table if not exists public.brand_unnamed (
  id uuid primary key default gen_random_uuid(),
  question int not null,
  answer jsonb not null
);

insert into public.brand_links (version, code) values
  ('leadership', 'lead-c5c1831652'), ('team', 'team-24d5e0ebc2') on conflict do nothing;

alter table public.brand_links enable row level security;
alter table public.brand_responses enable row level security;
alter table public.brand_unnamed enable row level security;
drop policy if exists brand_links_admin on public.brand_links;
drop policy if exists brand_responses_read on public.brand_responses;
drop policy if exists brand_responses_delete on public.brand_responses;
drop policy if exists brand_unnamed_read on public.brand_unnamed;
create policy brand_links_admin on public.brand_links for select to authenticated using (public.is_admin());
create policy brand_responses_read on public.brand_responses for select to authenticated using (public.is_admin());
create policy brand_responses_delete on public.brand_responses for delete to authenticated using (public.is_admin());
-- Held back until 3 people have finished (UNNAMED_MIN in src/lib/brand.ts), so nobody can be singled out early.
create policy brand_unnamed_read on public.brand_unnamed for select to authenticated using (
  public.is_admin() and (select count(*) from public.brand_responses where submitted_at is not null) >= 3);

-- Column grants keep drafts private: admins can see who has started, never what is in an unfinished draft.
revoke all on public.brand_links, public.brand_responses, public.brand_unnamed from anon, authenticated;
grant select on public.brand_links, public.brand_unnamed to authenticated;
grant select (id, version, name, created_at, updated_at, submitted_at) on public.brand_responses to authenticated;
grant delete on public.brand_responses to authenticated;
grant select, insert, update, delete on public.brand_links, public.brand_responses, public.brand_unnamed to service_role;

-- Finished answers only, for admins.
create or replace function public.brand_finished() returns table (id uuid, version text, name text, answers jsonb, submitted_at timestamptz)
language sql stable security definer set search_path = public as $$
  select id, version, name, answers, submitted_at from public.brand_responses
  where submitted_at is not null and public.is_admin() order by submitted_at
$$;

-- Send: lock the response and split off the unnamed answers in one step.
create or replace function public.brand_submit(p_token_hash text, p_answers jsonb, p_unnamed jsonb) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  update public.brand_responses set answers = p_answers, updated_at = now(), submitted_at = now()
    where token_hash = p_token_hash and submitted_at is null;
  if not found then return false; end if;
  insert into public.brand_unnamed (question, answer)
    select (x->>'question')::int, x->'answer' from jsonb_array_elements(p_unnamed) x;
  return true;
end $$;
revoke all on function public.brand_finished() from public, anon;
revoke all on function public.brand_submit(text, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.brand_finished() to authenticated;
grant execute on function public.brand_submit(text, jsonb, jsonb) to service_role;
