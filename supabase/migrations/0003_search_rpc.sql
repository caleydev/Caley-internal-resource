-- ============================================================================
-- 0003_search_rpc.sql — full-text search RPC
-- Caley Resource Hub
--
-- search_documents(q) searches BOTH:
--   1. Google Sheets tab content (document_chunks.content_tsv), and
--   2. Drive file names (documents.name),
-- joining back to documents for metadata.
--
-- SECURITY INVOKER: the function runs with the CALLER''s privileges, so the
-- RLS policies in 0002 apply automatically — results are department-filtered
-- without any extra logic here. (This is refined as needed in Phase 5.)
--
-- Snippets mark matches with the literal sentinels [[hl]] ... [[/hl]] (NOT HTML
-- tags), because ts_headline does not HTML-escape cell content. The frontend
-- escapes the text and renders these sentinels as <mark>, avoiding any HTML
-- injection from spreadsheet data.
-- ============================================================================

create or replace function public.search_documents(q text)
returns table (
  document_id   uuid,
  name          text,
  tab_name      text,
  snippet       text,
  owner_email   text,
  last_modified timestamptz,
  drive_url     text,
  rank          real
)
language sql
stable
security invoker
set search_path = public
as $$
  with tsq as (
    select websearch_to_tsquery('english', q) as query
  ),

  -- (1) Matches inside Sheets tab content. One row per matching chunk.
  content_hits as (
    select
      d.id           as document_id,
      d.name         as name,
      c.tab_name     as tab_name,
      ts_headline(
        'english', c.content, tsq.query,
        'StartSel=[[hl]],StopSel=[[/hl]],MaxFragments=2,MaxWords=22,MinWords=6'
      )              as snippet,
      d.owner_email  as owner_email,
      d.last_modified as last_modified,
      d.drive_url    as drive_url,
      ts_rank(c.content_tsv, tsq.query) as rank
    from public.document_chunks c
    join public.documents d on d.id = c.document_id
    cross join tsq
    where c.content_tsv @@ tsq.query
  ),

  -- (2) Matches on the file name itself (tab_name null). Small boost so an
  -- exact file-name hit ranks competitively with content hits.
  name_hits as (
    select
      d.id            as document_id,
      d.name          as name,
      null::text      as tab_name,
      ts_headline(
        'english', d.name, tsq.query,
        'StartSel=[[hl]],StopSel=[[/hl]],MaxFragments=1,MaxWords=20,MinWords=1'
      )               as snippet,
      d.owner_email   as owner_email,
      d.last_modified as last_modified,
      d.drive_url     as drive_url,
      ts_rank(to_tsvector('english', d.name), tsq.query) + 0.1 as rank
    from public.documents d
    cross join tsq
    where to_tsvector('english', d.name) @@ tsq.query
  )

  select * from content_hits
  union all
  select * from name_hits
  order by rank desc, name asc
  limit 100;
$$;

comment on function public.search_documents(text) is
  'Department-filtered (via RLS) full-text search over Sheets content and file names.';

revoke all on function public.search_documents(text) from public, anon;
grant execute on function public.search_documents(text) to authenticated;
