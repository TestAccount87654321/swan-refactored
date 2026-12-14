-- 0010_job_sheet.sql
--
-- Job Sheet: every semi-finished or finished good has its own job sheet.
-- A job sheet is a list of production steps; each step is a box with a
-- table of components to weigh. Each line picks one component (a raw
-- material or a semi-finished good) and a weight in kg (up to 3 decimal
-- places; the app rounds on save).
--
-- STAGED — apply together with the redeploy that ships the matching app
-- code. The live app has no Job Sheet tab and does not know these tables.

create table if not exists public.job_steps (
  id uuid primary key default gen_random_uuid(),
  -- The semi-finished or finished good this step belongs to.
  item_id uuid not null references public.items (id) on delete cascade,
  created_by text not null default 'admin',
  created_on timestamptz not null default now(),
  modified_by text not null default 'admin',
  modified_on timestamptz not null default now()
);

create table if not exists public.job_step_lines (
  id uuid primary key default gen_random_uuid(),
  step_id uuid not null references public.job_steps (id) on delete cascade,
  component_id uuid not null references public.items (id) on delete restrict,
  weight numeric not null check (weight > 0),
  created_by text not null default 'admin',
  created_on timestamptz not null default now(),
  modified_by text not null default 'admin',
  modified_on timestamptz not null default now()
);

create index if not exists job_steps_item_id_idx
  on public.job_steps (item_id);
create index if not exists job_step_lines_step_id_idx
  on public.job_step_lines (step_id);

-- Row Level Security: any authenticated user may read/write everything.
-- Anonymous users get nothing (no policy grants the anon role access).
alter table public.job_steps enable row level security;
alter table public.job_step_lines enable row level security;

drop policy if exists "authenticated full access" on public.job_steps;
create policy "authenticated full access" on public.job_steps
  for all
  to authenticated
  using (true)
  with check (true);

drop policy if exists "authenticated full access" on public.job_step_lines;
create policy "authenticated full access" on public.job_step_lines
  for all
  to authenticated
  using (true)
  with check (true);
