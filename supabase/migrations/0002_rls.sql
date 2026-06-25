-- ============================================================================
-- 0002_rls.sql — Row Level Security
-- Caley Resource Hub
--
-- Every read of documents/chunks is gated server-side by the caller''s
-- department(s), looked up from user_departments via auth.email().
-- The sync function uses the service_role key, which BYPASSES RLS, so all
-- writes happen there — no write policies are granted to app users.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Helper: the set of department ids the current user belongs to.
-- SECURITY DEFINER so it can read user_departments regardless of that table''s
-- own RLS, and so policies don''t recurse. STABLE + fixed search_path.
-- Returns an empty set for users with no mapping (they see nothing → Phase 3
-- shows them a "request access" screen).
-- ----------------------------------------------------------------------------
create or replace function public.current_user_department_ids()
returns setof uuid
language sql
stable
security definer
set search_path = public
as $$
  select ud.department_id
  from public.user_departments ud
  where lower(ud.email) = lower(auth.email());
$$;

revoke all on function public.current_user_department_ids() from public, anon;
grant execute on function public.current_user_department_ids() to authenticated;

-- ----------------------------------------------------------------------------
-- Enable RLS on all four tables.
-- ----------------------------------------------------------------------------
alter table public.departments      enable row level security;
alter table public.user_departments enable row level security;
alter table public.documents        enable row level security;
alter table public.document_chunks  enable row level security;

-- ----------------------------------------------------------------------------
-- departments: any authenticated user may read the list (needed to render the
-- directory grid labels). Counts shown in the UI are still gated because they
-- come from documents, which IS department-filtered below.
-- ----------------------------------------------------------------------------
drop policy if exists departments_select_authenticated on public.departments;
create policy departments_select_authenticated
  on public.departments
  for select
  to authenticated
  using (true);

-- ----------------------------------------------------------------------------
-- user_departments: a user may read only their OWN mapping rows. No insert/
-- update/delete policies → app users cannot change access (admin/service only).
-- ----------------------------------------------------------------------------
drop policy if exists user_departments_select_own on public.user_departments;
create policy user_departments_select_own
  on public.user_departments
  for select
  to authenticated
  using (lower(email) = lower((select auth.email())));

-- ----------------------------------------------------------------------------
-- documents: readable only when the document''s department is one of the
-- caller''s departments.
-- ----------------------------------------------------------------------------
drop policy if exists documents_select_by_department on public.documents;
create policy documents_select_by_department
  on public.documents
  for select
  to authenticated
  using (department_id in (select public.current_user_department_ids()));

-- ----------------------------------------------------------------------------
-- document_chunks: readable only when the PARENT document is in one of the
-- caller''s departments.
-- ----------------------------------------------------------------------------
drop policy if exists document_chunks_select_by_department on public.document_chunks;
create policy document_chunks_select_by_department
  on public.document_chunks
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.documents d
      where d.id = document_chunks.document_id
        and d.department_id in (select public.current_user_department_ids())
    )
  );
