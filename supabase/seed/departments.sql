-- ============================================================================
-- seed/departments.sql — the five Caley departments
-- Caley Resource Hub
--
-- slug values MUST match what FOLDER_DEPARTMENT_MAP uses in the sync function.
-- Idempotent: safe to run more than once.
-- ============================================================================

insert into public.departments (name, slug) values
  ('Health',     'health'),
  ('P&C',        'pc'),
  ('Medicare',   'medicare'),
  ('HR-Mgmt',    'hr-mgmt'),
  ('Accounting', 'accounting')
on conflict (slug) do update set name = excluded.name;

-- ----------------------------------------------------------------------------
-- Grant a user access by mapping their workspace email to a department.
-- This is a MANUAL admin task — there is no client-side way to do it.
-- Uncomment and edit, or run ad hoc. A user can be mapped to multiple depts.
--
-- insert into public.user_departments (email, department_id)
-- select 'jane@caleyinsurance.com', id from public.departments where slug = 'health'
-- on conflict (email, department_id) do nothing;
-- ----------------------------------------------------------------------------
