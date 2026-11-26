-- Ballast: Morning and Night rituals. Additive only.

-- Today's value when it isn't a core value: a starter word or one typed just for today.
alter table public.checkins add column if not exists day_value text;

-- The evening, one per date. id is "night-YYYY-MM-DD", so two devices write the same row.
create table if not exists public.nights (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  local_date date not null,
  wins text[] not null default '{}',
  connection text not null default '',
  drift text not null default '',
  closed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);
create index if not exists nights_user_updated on public.nights (user_id, updated_at);
alter table public.nights enable row level security;
drop policy if exists "own nights" on public.nights;
create policy "own nights" on public.nights for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- The shutdown list: open loops, each with an optional first move for tomorrow.
create table if not exists public.loops (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  local_date date not null,
  text text not null,
  first_move text,
  done_on date,
  position smallint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index if not exists loops_user_updated on public.loops (user_id, updated_at);
alter table public.loops enable row level security;
drop policy if exists "own loops" on public.loops;
create policy "own loops" on public.loops for all using (user_id = auth.uid()) with check (user_id = auth.uid());
