-- 0015_category_format_check.sql
--
-- Categories are no longer a fixed list per type. The CSV import
-- creates a category when it meets one that does not exist yet, so the
-- database now only checks the format: a category is null, or 1–3
-- capital letters or numbers (so it still fits the badge). All existing
-- categories (A, R, S, P, WC, WV, D, HC, HD, HB, AGO, WBW, AQT, DS,
-- BP, DP) already match that format, so no data changes.

alter table public.items
  drop constraint if exists items_category_check;

alter table public.items
  add constraint items_category_check check (
    category is null or category ~ '^[A-Z0-9]{1,3}$'
  );
