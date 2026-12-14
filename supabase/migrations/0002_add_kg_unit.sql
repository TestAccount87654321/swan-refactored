-- Swan BOM — add 'kg' as an allowed unit (2026-11-27).
-- Widens the existing unit check; existing Litre/pcs rows are unaffected.

ALTER TABLE public.items DROP CONSTRAINT IF EXISTS items_unit_check;
ALTER TABLE public.items ADD CONSTRAINT items_unit_check CHECK (unit in ('Litre', 'pcs', 'kg'));
