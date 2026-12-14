-- 0009_drop_selling_price.sql
--
-- Selling price (and the margin derived from it) is no longer needed, so
-- the column goes. Dropping the column also drops its check constraints
-- (items_selling_price_check and selling_price_finished_only).
--
-- WARNING: this permanently deletes the selling prices stored on the two
-- finished goods (Dark green in drum $1.00, Lavender drum $3.00). There is
-- no value to carry over anywhere.
--
-- STAGED — apply together with the redeploy that ships the matching app
-- code. The live app still reads/writes selling_price; dropping the column
-- first would break its finished-goods saves (the old code inserts the
-- column on every create/update).

alter table public.items drop column if exists selling_price;
