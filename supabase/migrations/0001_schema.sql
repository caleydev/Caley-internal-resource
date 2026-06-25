-- ============================================================================
-- 0001_schema.sql — core tables, columns, indexes
-- Caley Resource Hub
--
-- Apply order: 0001_schema -> 0002_rls -> 0003_search_rpc
-- Nothing here is auto-run. Apply only when explicitly instructed.
-- ============================================================================

-- gen_random_uuid() — built into PG13+, but ensure pgcrypto for older bases.
create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- departments
-- The five Caley departments. Seeded in supabase/seed/departments.sql.
-- ----------------------------------------------------------------------------
create table if not exists public.departments (
  id   uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique
);

comment on table public.departments is
  'Caley departments. slug values are referenced by FOLDER_DEPARTMENT_MAP in the sync function.';

-- ----------------------------------------------------------------------------
-- user_departments
-- Manual email -> department mapping. Drive does not expose org-chart info,
-- so access is granted by inserting rows here (admin task, never client-side).
-- A user may belong to more than one department.
-- ----------------------------------------------------------------------------
create table if not exists public.user_departments (
  id            uuid primary key default gen_random_uuid(),
  email         text not null,
  department_id uuid not null references public.departments(id) on delete cascade,
  created_at    timestamptz not null default now(),
  unique (email, department_id)
);

-- Case-insensitive lookups by email (matched against auth.email()).
create index if not exists idx_user_departments_email
  on public.user_departments (lower(email));

comment on table public.user_departments is
  'Manual mapping of workspace email -> department(s). Drives all access control.';

-- ----------------------------------------------------------------------------
-- documents
-- One row per indexed Drive file. department_id is the single source of truth
-- for the file''s department tag (chunks inherit it via their parent).
-- ----------------------------------------------------------------------------
create table if not exists public.documents (
  id            uuid primary key default gen_random_uuid(),
  drive_file_id text not null unique,                 -- upsert key
  name          text not null,
  folder_path   text,                                 -- human-readable path from the included folder
  owner_email   text,
  department_id uuid not null references public.departments(id),
  last_modified timestamptz,                          -- Drive modifiedTime
  drive_url     text,                                 -- Drive webViewLink
  indexed_at    timestamptz not null default now()
);

create index if not exists idx_documents_department
  on public.documents (department_id);

create index if not exists idx_documents_last_modified
  on public.documents (last_modified desc);

-- Expression GIN index to make file-NAME full-text search fast (used by the
-- search RPC alongside chunk-content search).
create index if not exists idx_documents_name_tsv
  on public.documents using gin (to_tsvector('english', name));

comment on table public.documents is
  'One row per indexed Drive file. department_id is the authoritative department tag.';

-- ----------------------------------------------------------------------------
-- document_chunks
-- Searchable text. For Google Sheets, one or more chunks per tab (chunking
-- strategy decided in Phase 4). content_tsv is a stored generated tsvector
-- with a GIN index for full-text search.
-- ----------------------------------------------------------------------------
create table if not exists public.document_chunks (
  id          uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.documents(id) on delete cascade,
  tab_name    text,                                   -- Sheets tab name; null for non-sheet files
  content     text not null,
  content_tsv tsvector generated always as
                (to_tsvector('english', coalesce(content, ''))) stored
);

create index if not exists idx_chunks_content_tsv
  on public.document_chunks using gin (content_tsv);

create index if not exists idx_chunks_document
  on public.document_chunks (document_id);

comment on table public.document_chunks is
  'Searchable text chunks. Department is resolved via the parent documents row.';
