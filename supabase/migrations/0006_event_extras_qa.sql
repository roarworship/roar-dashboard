-- Event travel, promo, contingency; Updates Q&A

alter table public.events add column if not exists promo jsonb not null default '{}'::jsonb;
alter table public.events add column if not exists host_registration_url text;
alter table public.events add column if not exists contingency_fund numeric(12,2);
alter table public.events add column if not exists contingency_returned boolean not null default false;

create table if not exists public.event_travel (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  origin text,
  mode text not null default 'Fly' check (mode in ('Fly','Drive','Local')),
  arrive text,
  depart text,
  ticket_url text,
  notes text,
  unique (event_id, user_id)
);
alter table public.event_travel enable row level security;
drop policy if exists travel_admin on public.event_travel;
drop policy if exists travel_self on public.event_travel;
create policy travel_admin on public.event_travel for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy travel_self on public.event_travel for select to authenticated using (user_id = auth.uid());

create table if not exists public.event_receipts (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events on delete cascade,
  on_date date not null default current_date,
  item text not null,
  amount numeric(12,2) not null default 0,
  link text,
  created_at timestamptz not null default now()
);
alter table public.event_receipts enable row level security;
drop policy if exists receipts_admin on public.event_receipts;
create policy receipts_admin on public.event_receipts for all to authenticated using (public.is_admin()) with check (public.is_admin());

create table if not exists public.questions (
  id uuid primary key default gen_random_uuid(),
  category text not null default 'General',
  body text not null,
  author uuid references public.profiles on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);
create table if not exists public.answers (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.questions on delete cascade,
  body text not null,
  author uuid references public.profiles on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);
alter table public.questions enable row level security;
alter table public.answers enable row level security;
drop policy if exists q_read on public.questions; drop policy if exists q_ins on public.questions; drop policy if exists q_del on public.questions;
drop policy if exists a_read on public.answers; drop policy if exists a_ins on public.answers; drop policy if exists a_del on public.answers;
create policy q_read on public.questions for select to authenticated using (true);
create policy q_ins on public.questions for insert to authenticated with check (author = auth.uid());
create policy q_del on public.questions for delete to authenticated using (author = auth.uid() or public.is_admin());
create policy a_read on public.answers for select to authenticated using (true);
create policy a_ins on public.answers for insert to authenticated with check (author = auth.uid());
create policy a_del on public.answers for delete to authenticated using (author = auth.uid() or public.is_admin());

grant select, insert, update, delete on public.event_travel, public.event_receipts, public.questions, public.answers to authenticated, service_role;
