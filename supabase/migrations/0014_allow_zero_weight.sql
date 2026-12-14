-- 0014_allow_zero_weight.sql
--
-- Job-sheet lines may weigh 0 kg: a zero-weight line is recorded in the
-- sheet and adds nothing to the formula. The app already allows zero
-- (validateJobSheet and the save check), but the original check
-- constraint (weight > 0, from 0010) rejected it at the database, so a
-- 0-weight line failed to save. Loosen the constraint to weight >= 0;
-- negative weights are still rejected.

alter table public.job_step_lines
  drop constraint if exists job_step_lines_weight_check;

alter table public.job_step_lines
  add constraint job_step_lines_weight_check check (weight >= 0);
