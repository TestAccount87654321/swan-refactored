-- 0012_user_roles.sql
--
-- Roles in the staff directory (the user table): only admins may use
-- Backup & data. Non-admin roles are strictly not allowed. Tan and
-- Yong are both admin; anyone added later defaults to staff (not
-- admin) until their role is set to admin here.

alter table public.staff_directory
  add column if not exists role text not null default 'staff'
  check (role in ('admin', 'staff'));

update public.staff_directory set role = 'admin'
  where email in ('ttistantan@gmail.com', 'yongtan5991@gmail.com');
