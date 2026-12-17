-- ROAR dashboard: team, onboarding, availability, to-dos, announcements, events

create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  email text not null,
  full_name text not null default '',
  role_title text not null default '',
  is_admin boolean not null default false,
  headshot_path text,
  city text,
  home_airport text,
  created_at timestamptz not null default now()
);

-- Personal details: admins + self only
create table if not exists public.profile_private (
  id uuid primary key references public.profiles on delete cascade,
  phone text,
  address text,
  birthday date,
  allergies text,
  emergency_contact text,
  updated_at timestamptz not null default now()
);

-- Onboarding progress: admins + self only
create table if not exists public.onboarding (
  id uuid primary key references public.profiles on delete cascade,
  invited_at timestamptz not null default now(),
  invited_by uuid references public.profiles,
  opened_at timestamptz,
  video_done_at timestamptz,
  login_done_at timestamptz,
  headshot_done_at timestamptz,
  dates_done_at timestamptz
);

-- Blocked dates: who is out, never why. Admins + self only.
create table if not exists public.blocked_dates (
  user_id uuid not null references public.profiles on delete cascade,
  day date not null,
  primary key (user_id, day)
);

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  assignee uuid not null references public.profiles on delete cascade,
  created_by uuid not null references public.profiles on delete cascade,
  due_on date,
  link text,
  done_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  headline text not null,
  body text not null default '',
  created_by uuid references public.profiles on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.announcement_acks (
  announcement_id uuid not null references public.announcements on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  acked_at timestamptz not null default now(),
  primary key (announcement_id, user_id)
);

create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  city text,
  venue text,
  starts_on date,
  ends_on date,
  kind text not null default 'Full ROAR Experience',
  cover_path text,
  created_at timestamptz not null default now()
);

create table if not exists public.settings (
  key text primary key,
  value text
);

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select is_admin from public.profiles where id = auth.uid()), false)
$$;

-- Non-admins can't promote themselves
create or replace function public.guard_profile_admin() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.is_admin is distinct from old.is_admin and not public.is_admin()
     and current_user not in ('postgres','service_role','supabase_admin') then
    raise exception 'Only admins can change admin access';
  end if;
  return new;
end $$;
drop trigger if exists profiles_guard_admin on public.profiles;
create trigger profiles_guard_admin before update on public.profiles
  for each row execute function public.guard_profile_admin();

alter table public.profiles enable row level security;
alter table public.profile_private enable row level security;
alter table public.onboarding enable row level security;
alter table public.blocked_dates enable row level security;
alter table public.tasks enable row level security;
alter table public.announcements enable row level security;
alter table public.announcement_acks enable row level security;
alter table public.events enable row level security;
alter table public.settings enable row level security;

do $$ declare r record; begin
  for r in select policyname, tablename from pg_policies where schemaname = 'public' loop
    execute format('drop policy %I on public.%I', r.policyname, r.tablename);
  end loop;
end $$;

-- profiles: whole team can see names/roles/photos; self or admin edits
create policy profiles_read on public.profiles for select to authenticated using (true);
create policy profiles_update on public.profiles for update to authenticated
  using (id = auth.uid() or public.is_admin()) with check (id = auth.uid() or public.is_admin());
create policy profiles_admin_delete on public.profiles for delete to authenticated using (public.is_admin());

-- private details + onboarding + blocked dates: self or admin
create policy private_rw on public.profile_private for all to authenticated
  using (id = auth.uid() or public.is_admin()) with check (id = auth.uid() or public.is_admin());
create policy onboarding_read on public.onboarding for select to authenticated
  using (id = auth.uid() or public.is_admin());
create policy onboarding_update on public.onboarding for update to authenticated
  using (id = auth.uid() or public.is_admin()) with check (id = auth.uid() or public.is_admin());
create policy blocked_rw on public.blocked_dates for all to authenticated
  using (user_id = auth.uid() or public.is_admin()) with check (user_id = auth.uid() or public.is_admin());

-- tasks: see your own (or ones you made); only admins assign to others
create policy tasks_read on public.tasks for select to authenticated
  using (assignee = auth.uid() or created_by = auth.uid() or public.is_admin());
create policy tasks_insert on public.tasks for insert to authenticated
  with check (created_by = auth.uid() and (assignee = auth.uid() or public.is_admin()));
create policy tasks_update on public.tasks for update to authenticated
  using (assignee = auth.uid() or created_by = auth.uid() or public.is_admin());
create policy tasks_delete on public.tasks for delete to authenticated
  using (created_by = auth.uid() or public.is_admin());

-- announcements: everyone reads, admins write; acks are your own (admins see all)
create policy ann_read on public.announcements for select to authenticated using (true);
create policy ann_write on public.announcements for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy ack_read on public.announcement_acks for select to authenticated
  using (user_id = auth.uid() or public.is_admin());
create policy ack_insert on public.announcement_acks for insert to authenticated
  with check (user_id = auth.uid());

-- events: everyone reads, admins write
create policy events_read on public.events for select to authenticated using (true);
create policy events_write on public.events for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- settings: everyone reads, admins write
create policy settings_read on public.settings for select to authenticated using (true);
create policy settings_write on public.settings for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- headshots bucket: public images, each person writes only their own folder (admins any)
insert into storage.buckets (id, name, public) values ('headshots', 'headshots', true)
  on conflict (id) do nothing;
drop policy if exists headshots_write on storage.objects;
drop policy if exists headshots_update on storage.objects;
drop policy if exists headshots_delete on storage.objects;
create policy headshots_write on storage.objects for insert to authenticated
  with check (bucket_id = 'headshots' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));
create policy headshots_update on storage.objects for update to authenticated
  using (bucket_id = 'headshots' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));
create policy headshots_delete on storage.objects for delete to authenticated
  using (bucket_id = 'headshots' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));
