-- Swan BOM — staff directory for name-based sign-in (2026-11-27).
-- Lets staff sign in with their name or their email: the sign-in screen
-- looks a typed name up here to find the email. The table holds names and
-- emails only — no passwords — and is readable before sign-in so the
-- lookup can happen; only the service role can write to it.

create table if not exists public.staff_directory (
  id uuid primary key default gen_random_uuid(),
  display_name text not null unique,
  email text not null unique,
  created_on timestamptz not null default now()
);

alter table public.staff_directory enable row level security;

drop policy if exists "Anyone can read the staff directory"
  on public.staff_directory;
create policy "Anyone can read the staff directory"
  on public.staff_directory for select using (true);

insert into public.staff_directory (display_name, email) values
  ('Tan', 'ttistantan@gmail.com'),
  ('Yong', 'yongtan5991@gmail.com')
on conflict do nothing;
