-- Ballast: "A promise to yourself", marked in the evening. Additive only.
-- Only two results exist: kept, or changed course. Unmarked is null. There is no failed or broken state.
alter table public.entries add column if not exists promise_result text check (promise_result in ('kept', 'changed'));
alter table public.entries add column if not exists promise_note text;
