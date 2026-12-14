-- Swan BOM — split the single additional cost into production cost,
-- packaging cost and an adjustment %.
--
-- STAGED — apply together with the redeploy of the renamed app code,
-- after migrations 0005–0007. The live app still reads and writes the
-- additional_cost column: dropping it first would break its saves.
-- Existing additional_cost values move into production_cost, so item
-- totals do not change. The adjustment % applies to the formula cost
-- only (production and packaging are not included) and may be negative.

alter table public.items drop constraint if exists items_additional_cost_check;

alter table public.items
  add column if not exists production_cost numeric NOT NULL DEFAULT 0
    check (production_cost >= 0),
  add column if not exists packaging_cost numeric NOT NULL DEFAULT 0
    check (packaging_cost >= 0),
  add column if not exists adjustment_pct numeric NOT NULL DEFAULT 0;

-- Move any existing additional cost into production cost, then drop the
-- old column. Guarded so the migration can be re-run safely.
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'items'
      and column_name = 'additional_cost'
  ) then
    update public.items set production_cost = additional_cost;
    alter table public.items drop column additional_cost;
  end if;
end $$;
