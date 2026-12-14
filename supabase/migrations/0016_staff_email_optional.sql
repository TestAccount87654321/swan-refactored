-- 0016_staff_email_optional.sql
--
-- The staff directory email is no longer mandatory: a staff member
-- can be created without an email (the sign-in screen looks their
-- name up here, and when there is no email it signs them in with an
-- internal placeholder address built from the name, e.g.
-- lean@swan.local). The unique constraint stays — Postgres allows
-- more than one NULL in a unique column.

alter table public.staff_directory
  alter column email drop not null;
