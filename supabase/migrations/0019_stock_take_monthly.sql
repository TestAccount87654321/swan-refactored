-- 0019_stock_take_monthly.sql
--
-- Monthly Stock Take history: one row per item per month, holding the
-- stock take as of the last save in that month. The app upserts the
-- full stock take (every semi-finished and finished good) on every
-- Stock Take save and reset, so each month always holds its last
-- input — earlier saves in the same month are overwritten, not kept.
-- The unit cost is stored too (the rolled cost per kg at save time),
-- so a past month's totals are what they were, even if costs change
-- later. (Migration 0020 drops the foreign key and adds the item's
-- code, type and category to each row, so deleting an item no longer
-- erases its monthly history.)

create table if not exists public.stock_take_monthly (
  month text not null,
  item_id uuid not null references public.items (id) on delete cascade,
  stock_qty numeric not null default 0,
  unit_cost numeric not null default 0,
  saved_by text not null default 'admin',
  saved_on timestamptz not null default now(),
  primary key (month, item_id),
  constraint stock_take_monthly_month_format
    check (month ~ '^[0-9]{4}-[0-9]{2}$')
);

-- Row Level Security: any authenticated user may read/write everything.
-- Anonymous users get nothing (no policy grants the anon role access).
alter table public.stock_take_monthly enable row level security;

drop policy if exists "authenticated full access" on public.stock_take_monthly;
create policy "authenticated full access" on public.stock_take_monthly
  for all
  to authenticated
  using (true)
  with check (true);
