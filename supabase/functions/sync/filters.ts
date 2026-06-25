// ----------------------------------------------------------------------------
// Allowlist / denylist + keyword exclusion.
//
// The keyword check runs on file names AND sheet tab names BEFORE any file
// content is opened. A single match means the file is skipped entirely.
// ----------------------------------------------------------------------------

/** True if `name` contains any exclusion keyword (case-insensitive). */
export function matchesExclusionKeyword(name: string, keywords: string[]): boolean {
  const lower = name.toLowerCase();
  return keywords.some((kw) => lower.includes(kw));
}

/** True if this folder must never be walked. */
export function isExcludedFolder(folderId: string, excluded: Set<string>): boolean {
  return excluded.has(folderId);
}
