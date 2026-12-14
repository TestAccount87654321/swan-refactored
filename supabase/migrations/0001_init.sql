-- Swan BOM — initial schema
-- Run with: supabase db push (or paste into the Supabase SQL editor).
-- Production data starts EMPTY: no seed rows are inserted here.

create table if not exists public.items (
  id uuid primary key default gen_random_uuid(),
  sku text not null unique,
  name text not null,
  description text not null default '',
  type text not null check (type in ('raw', 'semi', 'finished')),
  unit text not null check (unit in ('Litre', 'pcs')),
  -- Unit cost entered for raw materials only. Semi-finished goods and end
  -- products always store 0 here — their cost comes from their formula.
  -- The rolled cost is computed by the app, not stored.
  cost numeric not null default 0 check (cost >= 0),
  stock_qty numeric not null default 0 check (stock_qty >= 0),
  -- Selling price: end products ONLY, and mandatory for them.
  selling_price numeric check (selling_price is null or selling_price > 0),
  created_by text not null default 'admin',
  created_on timestamptz not null default now(),
  modified_by text not null default 'admin',
  modified_on timestamptz not null default now(),
  constraint selling_price_finished_only
    check (
      (type = 'finished' and selling_price is not null)
      or (type <> 'finished' and selling_price is null)
    )
);

create table if not exists public.bom_lines (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.items (id) on delete cascade,
  component_id uuid not null references public.items (id) on delete restrict,
  qty numeric not null check (qty > 0),
  created_by text not null default 'admin',
  created_on timestamptz not null default now(),
  modified_by text not null default 'admin',
  modified_on timestamptz not null default now(),
  constraint bom_lines_unique_component unique (item_id, component_id)
);

create index if not exists bom_lines_item_id_idx
  on public.bom_lines (item_id);
create index if not exists bom_lines_component_id_idx
  on public.bom_lines (component_id);
create index if not exists items_type_idx
  on public.items (type);

-- Row Level Security: any authenticated user may read/write everything.
-- Anonymous users get nothing (no policy grants the anon role access).
alter table public.items enable row level security;
alter table public.bom_lines enable row level security;

drop policy if exists "authenticated full access" on public.items;
create policy "authenticated full access" on public.items
  for all
  to authenticated
  using (true)
  with check (true);

drop policy if exists "authenticated full access" on public.bom_lines;
create policy "authenticated full access" on public.bom_lines
  for all
  to authenticated
  using (true)
  with check (true);
