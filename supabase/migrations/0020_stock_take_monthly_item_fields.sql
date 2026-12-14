-- 0020_stock_take_monthly_item_fields.sql
--
-- The monthly snapshot is a standalone history record, so it keeps the
-- item's code, type and category with it. Deleting an item must not
-- erase its monthly history, so the foreign key to items is dropped
-- (the item_id stays as a stable key, but the row no longer depends
-- on the item still existing). A past month's view reads everything
-- from its own snapshot rows.

alter table public.stock_take_monthly
  add column if not exists code text not null default '',
  add column if not exists type text not null default 'semi',
  add column if not exists category text;

alter table public.stock_take_monthly
  drop constraint if exists stock_take_monthly_item_id_fkey;
