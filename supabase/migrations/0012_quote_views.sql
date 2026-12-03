-- Ballast: which quote-bank entries a person has seen, so none repeats within 21 days. Additive only.
-- id is "qv-YYYY-MM-DD-practice", so reopening the app or a second device writes the same row.
create table if not exists public.quote_views (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  local_date date not null,
  quote_id text not null,
  practice_id text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);
create index if not exists quote_views_user_updated on public.quote_views (user_id, updated_at);
alter table public.quote_views enable row level security;
drop policy if exists "own quote views" on public.quote_views;
create policy "own quote views" on public.quote_views for all using (user_id = auth.uid()) with check (user_id = auth.uid());
