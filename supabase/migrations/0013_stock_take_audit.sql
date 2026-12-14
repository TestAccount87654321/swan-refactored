-- 0013_stock_take_audit.sql
--
-- Stock Take audit: when the stock take was last saved or last reset,
-- and by whom. A single row (id = 1); the app upserts it on every save
-- or reset. The stock amounts themselves live on the items (stock_qty).

create table if not exists public.stock_take_audit (
  id int primary key default 1,
  last_saved_by text,
  last_saved_on timestamptz,
  last_reset_by text,
  last_reset_on timestamptz,
  constraint stock_take_audit_single_row check (id = 1)
);

insert into public.stock_take_audit (id) values (1)
  on conflict (id) do nothing;

-- Row Level Security: any authenticated user may read/write everything.
-- Anonymous users get nothing (no policy grants the anon role access).
alter table public.stock_take_audit enable row level security;

drop policy if exists "authenticated full access" on public.stock_take_audit;
create policy "authenticated full access" on public.stock_take_audit
  for all
  to authenticated
  using (true)
  with check (true);
