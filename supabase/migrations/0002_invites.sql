-- Personal setup links (7 days). Server-only: RLS on, no policies.
create table if not exists public.invites (
  token_hash text primary key,
  user_id uuid not null references public.profiles on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
alter table public.invites enable row level security;
