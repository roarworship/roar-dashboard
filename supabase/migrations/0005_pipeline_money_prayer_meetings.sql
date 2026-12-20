-- Pipeline, Finances, Community (prayer), Meetings

create table if not exists public.inquiries (
  id uuid primary key default gen_random_uuid(),
  stage text not null default 'Inquiry' check (stage in ('Inquiry','Discovery Call','Proposal','Booked','Passed')),
  contact_name text not null,
  contact_title text,
  email text,
  phone text,
  org text not null,
  org_type text,
  city text,
  state text,
  request text,
  timeframe text,
  room_size text,
  audience text,
  website text,
  message text,
  source text not null default 'Website',
  notes text,
  checklist jsonb not null default '{}'::jsonb,
  event_id uuid references public.events on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  on_date date not null default current_date,
  direction text not null check (direction in ('in','out')),
  category text not null,
  description text not null,
  amount numeric(12,2) not null check (amount >= 0),
  event_id uuid references public.events on delete set null,
  supporter_id uuid,
  created_at timestamptz not null default now()
);

create table if not exists public.supporters (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  kind text not null default 'Individual',
  asked_via text,
  status text not null default 'Asked' check (status in ('Asked','Follow up','Pledged','Received')),
  pledged numeric(12,2),
  email text,
  notes text,
  updated_at timestamptz not null default now()
);
do $$ begin
  alter table public.transactions add constraint transactions_supporter_fk foreign key (supporter_id) references public.supporters on delete set null;
exception when duplicate_object then null; end $$;

create table if not exists public.prayer_requests (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  request text not null,
  city text,
  phone text,
  wants_call boolean not null default false,
  status text not null default 'To Call' check (status in ('To Call','Called')),
  assignee uuid references public.profiles on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.meetings (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  starts_at timestamptz not null,
  join_link text,
  agenda text,
  recording_link text,
  notes_link text,
  slides_link text,
  created_at timestamptz not null default now()
);

alter table public.inquiries enable row level security;
alter table public.transactions enable row level security;
alter table public.supporters enable row level security;
alter table public.prayer_requests enable row level security;
alter table public.meetings enable row level security;

drop policy if exists inquiries_admin on public.inquiries;
drop policy if exists tx_admin on public.transactions;
drop policy if exists sup_admin on public.supporters;
create policy inquiries_admin on public.inquiries for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy tx_admin on public.transactions for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy sup_admin on public.supporters for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Prayer: admins see all; the person calling sees only requests assigned to them
drop policy if exists prayer_read on public.prayer_requests;
drop policy if exists prayer_update on public.prayer_requests;
drop policy if exists prayer_admin on public.prayer_requests;
create policy prayer_read on public.prayer_requests for select to authenticated using (public.is_admin() or assignee = auth.uid());
create policy prayer_update on public.prayer_requests for update to authenticated using (public.is_admin() or assignee = auth.uid()) with check (public.is_admin() or assignee = auth.uid());
create policy prayer_admin on public.prayer_requests for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Meetings: everyone reads, admins write
drop policy if exists meetings_read on public.meetings;
drop policy if exists meetings_write on public.meetings;
create policy meetings_read on public.meetings for select to authenticated using (true);
create policy meetings_write on public.meetings for all to authenticated using (public.is_admin()) with check (public.is_admin());

grant select, insert, update, delete on public.inquiries, public.transactions, public.supporters, public.prayer_requests, public.meetings to authenticated, service_role;

alter table public.inquiries add column if not exists airport text;
alter table public.inquiries add column if not exists proposal jsonb;
alter table public.inquiries add column if not exists proposal_sent_at timestamptz;

create table if not exists public.host_contracts (
  id uuid primary key default gen_random_uuid(),
  event_id uuid references public.events on delete cascade,
  host text not null,
  total numeric(12,2),
  status text not null default 'Draft' check (status in ('Draft','Sent','Signed')),
  deposit text not null default 'Not yet' check (deposit in ('Not yet','Paid')),
  balance_note text,
  file_id uuid references public.files on delete set null,
  created_at timestamptz not null default now()
);
create table if not exists public.payouts (
  id uuid primary key default gen_random_uuid(),
  event_id uuid references public.events on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  amount numeric(12,2) not null,
  status text not null default 'Pending' check (status in ('Pending','Paid')),
  paid_on date,
  created_at timestamptz not null default now()
);
alter table public.host_contracts enable row level security;
alter table public.payouts enable row level security;
drop policy if exists contracts_admin on public.host_contracts;
create policy contracts_admin on public.host_contracts for all to authenticated using (public.is_admin()) with check (public.is_admin());
-- Payouts: admins all; each person can see their own
drop policy if exists payouts_admin on public.payouts;
drop policy if exists payouts_self on public.payouts;
create policy payouts_admin on public.payouts for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy payouts_self on public.payouts for select to authenticated using (user_id = auth.uid());

-- Files can belong to a person (HR files on their profile). Those are admin-only regardless of folder.
alter table public.files add column if not exists person_id uuid references public.profiles on delete cascade;
drop policy if exists files_read on public.files;
create policy files_read on public.files for select to authenticated
  using (public.is_admin() or (person_id is null and folder not in ('HR & Legal','Media Kit')));

grant select, insert, update, delete on public.host_contracts, public.payouts to authenticated, service_role;
insert into public.settings (key, value) values ('giving_goal', '25000'), ('giving_campaign', 'Fund the Next Room') on conflict (key) do nothing;
