-- 0011_job_sheet_remarks.sql
--
-- Job sheet lines gain an optional Remarks column: a free-text note
-- per line (for example a production instruction). It is not
-- mandatory — a line may have no remark. It is a job-sheet-only
-- annotation: it does not feed into the formula.

alter table public.job_step_lines
  add column if not exists remarks text;
