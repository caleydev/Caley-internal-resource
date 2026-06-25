import { supabase } from "./supabaseClient";
import type { Document } from "./types";

/**
 * Count of documents in a department. RLS gates this to departments the caller
 * belongs to (a department they can't see returns 0). `head: true` fetches the
 * count without transferring rows.
 */
export async function countDocumentsByDepartment(departmentId: string): Promise<number> {
  const { count, error } = await supabase
    .from("documents")
    .select("id", { count: "exact", head: true })
    .eq("department_id", departmentId);

  if (error) {
    console.error("Count failed:", error.message);
    return 0;
  }
  return count ?? 0;
}

/** Documents in a department, alphabetical. RLS-gated. */
export async function listDocumentsByDepartment(departmentId: string): Promise<Document[]> {
  const { data, error } = await supabase
    .from("documents")
    .select("id, drive_file_id, name, folder_path, owner_email, department_id, last_modified, drive_url, indexed_at")
    .eq("department_id", departmentId)
    .order("name", { ascending: true });

  if (error) {
    console.error("Listing failed:", error.message);
    throw new Error("Could not load documents.");
  }
  return (data ?? []) as Document[];
}
