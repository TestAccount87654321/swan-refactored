-- Swan BOM — add a category code per item type.
--
-- STAGED — apply together with the redeploy of the renamed app code,
-- after migration 0005 (which renames the 'finished' type value to
-- 'finished_goods'; this constraint refers to that value).
-- Category is optional: existing rows get NULL and the form offers a
-- blank choice. When set, the value must belong to the item's type:
-- raw A/R/S/P, semi WC/WV/D/HC/HD/HB, finished goods AGO/WBW/AQT/DS/BP/DP.

alter table public.items
  add column if not exists category text;

alter table public.items
  add constraint items_category_check check (
    category is null
    or (type = 'raw' and category in ('A', 'R', 'S', 'P'))
    or (type = 'semi' and category in ('WC', 'WV', 'D', 'HC', 'HD', 'HB'))
    or (type = 'finished_goods' and category in ('AGO', 'WBW', 'AQT', 'DS', 'BP', 'DP'))
  );
