-- Event hubs + Library

alter table public.events
  add column if not exists status text not null default 'upcoming' check (status in ('upcoming','past')),
  add column if not exists host text,
  add column if not exists date_label text,
  add column if not exists theme text,
  add column if not exists verse text,
  add column if not exists verse_ref text,
  add column if not exists call_time text,
  add column if not exists dress_code text,
  add column if not exists hotel text,
  add column if not exists attendance int,
  add column if not exists baptisms int,
  add column if not exists decisions int;

create table if not exists public.event_flow (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events on delete cascade,
  position int not null default 0,
  item text not null,
  lead text
);
create table if not exists public.event_songs (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events on delete cascade,
  position int not null default 0,
  title text not null,
  lead_id uuid references public.profiles on delete set null,
  song_key text,
  link text
);
create table if not exists public.event_itinerary (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events on delete cascade,
  day_label text not null,
  time_label text,
  item text not null,
  position int not null default 0
);
create table if not exists public.event_contacts (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events on delete cascade,
  role text,
  name text not null,
  phone text
);
create table if not exists public.event_rsvps (
  event_id uuid not null references public.events on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  answer text not null check (answer in ('Yes','Maybe','No')),
  updated_at timestamptz not null default now(),
  primary key (event_id, user_id)
);
create table if not exists public.event_testimonies (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.files (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  folder text not null check (folder in ('Team','Worship','Events','Brand','HR & Legal','Media Kit')),
  subgroup text,
  event_id uuid references public.events on delete set null,
  storage_path text,
  url text,
  mime text,
  size_bytes bigint,
  created_by uuid references public.profiles on delete set null,
  created_at timestamptz not null default now()
);

alter table public.event_flow enable row level security;
alter table public.event_songs enable row level security;
alter table public.event_itinerary enable row level security;
alter table public.event_contacts enable row level security;
alter table public.event_rsvps enable row level security;
alter table public.event_testimonies enable row level security;
alter table public.files enable row level security;

-- Event details: whole team reads, admins write
do $$ declare t text; begin
  foreach t in array array['event_flow','event_songs','event_itinerary','event_contacts'] loop
    execute format('drop policy if exists %1$s_read on public.%1$s', t);
    execute format('drop policy if exists %1$s_write on public.%1$s', t);
    execute format('create policy %1$s_read on public.%1$s for select to authenticated using (true)', t);
    execute format('create policy %1$s_write on public.%1$s for all to authenticated using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
end $$;

-- RSVPs: your own answer; admins see everyone's
drop policy if exists rsvp_read on public.event_rsvps;
drop policy if exists rsvp_write on public.event_rsvps;
create policy rsvp_read on public.event_rsvps for select to authenticated using (user_id = auth.uid() or public.is_admin());
create policy rsvp_write on public.event_rsvps for all to authenticated
  using (user_id = auth.uid() or public.is_admin()) with check (user_id = auth.uid() or public.is_admin());

-- Testimonies: admins only (debrief)
drop policy if exists testimony_admin on public.event_testimonies;
create policy testimony_admin on public.event_testimonies for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Files: HR & Legal and Media Kit are admin-only; the rest the whole team reads. Admins write.
drop policy if exists files_read on public.files;
drop policy if exists files_write on public.files;
create policy files_read on public.files for select to authenticated
  using (folder not in ('HR & Legal','Media Kit') or public.is_admin());
create policy files_write on public.files for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Private storage bucket. Paths start with the folder slug: team/, worship/, events/, brand/, hr/, media-kit/
insert into storage.buckets (id, name, public) values ('library', 'library', false) on conflict (id) do nothing;
drop policy if exists library_read on storage.objects;
drop policy if exists library_write on storage.objects;
drop policy if exists library_update on storage.objects;
drop policy if exists library_delete on storage.objects;
create policy library_read on storage.objects for select to authenticated
  using (bucket_id = 'library' and ((storage.foldername(name))[1] not in ('hr','media-kit') or public.is_admin()));
create policy library_write on storage.objects for insert to authenticated with check (bucket_id = 'library' and public.is_admin());
create policy library_update on storage.objects for update to authenticated using (bucket_id = 'library' and public.is_admin());
create policy library_delete on storage.objects for delete to authenticated using (bucket_id = 'library' and public.is_admin());

grant select, insert, update, delete on public.event_flow, public.event_songs, public.event_itinerary, public.event_contacts,
  public.event_rsvps, public.event_testimonies, public.files to authenticated, service_role;

-- ROAR's events so far (from Salima's list, 2026-12-16)
insert into public.events (name, city, status, date_label, starts_on, ends_on, venue, kind)
select * from (values
  ('ROAR Pop-up: Huntsville', 'Huntsville, AL', 'upcoming', 'Date TBD', null::date, null::date, null, 'Pop-up'),
  ('ROAR DMV', 'DMV', 'upcoming', 'Date TBD', null, null, null, 'Full ROAR Experience'),
  ('ROAR Pop-up: Seattle', 'Seattle, WA', 'upcoming', 'Date TBD', null, null, null, 'Pop-up'),
  ('ROAR Pop-up: Minneapolis', 'Minneapolis, MN', 'upcoming', 'Date TBD', null, null, null, 'Pop-up'),
  ('ROAR NorCal', 'Northern California', 'upcoming', 'Date TBD', null, null, null, 'Full ROAR Experience'),
  ('ROAR New Jersey', 'New Jersey', 'past', null, '2026-09-24', '2026-09-27', 'SDA Church of the Oranges', 'Full ROAR Experience'),
  ('ROAR NorCal (Sacramento)', 'Sacramento, CA', 'past', null, '2026-10-08', '2026-10-11', null, 'Full ROAR Experience'),
  ('ROAR Huntsville', 'Huntsville, AL', 'past', 'Date to add', null, null, null, 'Full ROAR Experience'),
  ('ROAR Cincinnati', 'Cincinnati, OH', 'past', 'Date to add', null, null, null, 'Full ROAR Experience'),
  ('ROAR DMV (Past)', 'DMV', 'past', 'Date to add', null, null, null, 'Full ROAR Experience')
) v where not exists (select 1 from public.events);
