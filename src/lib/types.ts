/**
 * Shared types mirroring the Supabase schema (defined in Phase 2).
 * Kept here so frontend and any client helpers share one source of truth.
 */

export interface Department {
  id: string;
  name: string;
  slug: string;
}

export interface Document {
  id: string;
  drive_file_id: string;
  name: string;
  folder_path: string | null;
  owner_email: string | null;
  department_id: string;
  last_modified: string | null; // ISO timestamp
  drive_url: string | null;
  indexed_at: string;
}

export interface DocumentChunk {
  id: string;
  document_id: string;
  tab_name: string | null;
  content: string;
}

/** Shape returned by the `search_documents` RPC (Phase 5). */
export interface SearchResult {
  document_id: string;
  name: string;
  tab_name: string | null;
  snippet: string;
  owner_email: string | null;
  last_modified: string | null;
  drive_url: string | null;
  rank: number;
}
