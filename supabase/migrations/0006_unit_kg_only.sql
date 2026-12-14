-- Swan BOM — kg becomes the only unit.
--
-- STAGED — do NOT apply until the renamed app code is redeployed.
-- The live app still lets staff pick Litre/pcs on create/edit: tightening
-- the check first would make those saves fail. Apply this migration
-- immediately before (or with) the redeploy of the renamed code.
-- The conversion keeps every quantity's number and relabels it kg:
-- 12 rows were Litre and 1 row was pcs at staging time (checked 30 Nov
-- 2026). If any of those quantities need a real unit conversion rather
-- than a relabel, correct the numbers before applying this.

alter table public.items drop constraint if exists items_unit_check;

update public.items set unit = 'kg' where unit <> 'kg';

alter table public.items add constraint items_unit_check
  check (unit = 'kg');
