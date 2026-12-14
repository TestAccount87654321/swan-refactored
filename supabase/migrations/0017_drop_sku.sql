-- 0017_drop_sku.sql
--
-- The SKU is removed for good: the code is the only identifier an
-- item needs. The SKU kept blocking uploads ("SKU already exists")
-- and it was never shown in the app. Formulas reference items by
-- their database id, so dropping this column does not touch any
-- formula or job sheet data. The formulas CSV now identifies items
-- by code instead of SKU.

alter table public.items drop column if exists sku;
