-- Swan BOM — rename item type 'finished' to 'finished_goods'
-- (display name "Finished goods").
--
-- STAGED — do NOT apply until the renamed app code is redeployed.
-- The live app still filters and saves finished items as type
-- 'finished': renaming the rows first would make finished goods
-- disappear from its list, and new finished-good saves would fail
-- the type check. Apply this migration immediately before (or with)
-- the redeploy of the renamed code.
-- Live DB at staging time (checked 30 Nov 2026): 2 rows of type
-- 'finished', 8 raw, 5 semi.

alter table public.items drop constraint if exists items_type_check;
alter table public.items drop constraint if exists selling_price_finished_only;

update public.items set type = 'finished_goods' where type = 'finished';

alter table public.items add constraint items_type_check
  check (type in ('raw', 'semi', 'finished_goods'));
alter table public.items add constraint selling_price_finished_only
  check (
    (type = 'finished_goods' and selling_price is not null)
    or (type <> 'finished_goods' and selling_price is null)
  );
