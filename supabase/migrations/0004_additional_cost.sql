-- Swan BOM — optional additional cost for semi-finished goods and end
-- products (2026-11-27). Added to the formula cost to make the total
-- (rolled) cost. Raw materials do not use it (always 0). Existing rows
-- get 0, so their rolled costs are unchanged.

ALTER TABLE public.items
  ADD COLUMN IF NOT EXISTS additional_cost numeric NOT NULL DEFAULT 0
    CHECK (additional_cost >= 0);
