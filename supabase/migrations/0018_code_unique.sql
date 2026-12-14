-- 0018_code_unique.sql
--
-- The code is the item's primary key: it is the only identifier
-- (the SKU is gone), so the database itself now guarantees that no
-- two items share a code. The match is case-insensitive, the same
-- rule the create form and the import already enforce. The internal
-- uuid id stays as the technical primary key that formulas and job
-- sheets link by — it is never shown and never changes.

create unique index if not exists items_code_unique
  on public.items (upper(name));
