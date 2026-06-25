import { supabase } from "./supabaseClient";
import type { SearchResult } from "./types";

/**
 * Full-text search over Sheets content and Drive file names.
 *
 * Calls the `search_documents(q)` RPC (defined in
 * supabase/migrations/0003_search_rpc.sql). That function is SECURITY INVOKER,
 * so the caller's RLS applies: results are automatically limited to the
 * logged-in user's department(s). No client-side filtering is relied upon.
 *
 * Returns [] for blank queries without hitting the network.
 */
export async function searchDocuments(query: string): Promise<SearchResult[]> {
  const q = query.trim();
  if (!q) return [];

  const { data, error } = await supabase.rpc("search_documents", { q });
  if (error) {
    console.error("Search failed:", error.message);
    throw new Error("Search failed. Please try again.");
  }
  return (data ?? []) as SearchResult[];
}
