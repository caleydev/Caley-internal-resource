// ============================================================================
// sync — Supabase Edge Function
//
// Walks ONLY the folders in INCLUDED_FOLDER_IDS (allowlist), never descending
// into EXCLUDED_FOLDER_IDS. Before reading any content, file names AND sheet
// tab names are checked against EXCLUSION_KEYWORDS — a match skips the whole
// file. Google Sheets content is chunked and indexed; every other file type is
// indexed by name only. Each row is tagged with a department from
// FOLDER_DEPARTMENT_MAP.
//
// DRY_RUN=true logs which files it WOULD index (name, folder, department) and
// reads NO content and writes NOTHING to the database.
//
// Auth: read-only Google scopes via a domain-delegated service account.
// Never logs tokens, keys, or file contents.
// ============================================================================

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";
import { loadConfig, type SyncConfig } from "./config.ts";
import { getAccessToken } from "./googleAuth.ts";
import { FOLDER_MIME, SHEET_MIME, listChildren, type DriveFile } from "./drive.ts";
import { getTabNames, getTabValues } from "./sheets.ts";
import { isExcludedFolder, matchesExclusionKeyword } from "./filters.ts";
import * as log from "./log.ts";

interface Stats {
  dryRun: boolean;
  foldersWalked: number;
  filesSeen: number;
  indexed: number; // documents indexed (or would-index in dry run)
  chunks: number; // chunks written
  skippedKeyword: number;
  skippedFoldersNoDept: number;
}

const CHUNK_INSERT_BATCH = 500;

Deno.serve(async () => {
  let cfg: SyncConfig;
  try {
    cfg = loadConfig();
  } catch (e) {
    log.error("Config error", { message: (e as Error).message });
    return json({ error: "configuration error" }, 500);
  }

  try {
    const stats = await runSync(cfg);
    log.info("Sync complete", { ...stats });
    return json(stats, 200);
  } catch (e) {
    log.error("Sync failed", { message: (e as Error).message });
    return json({ error: "sync failed" }, 500);
  }
});

async function runSync(cfg: SyncConfig): Promise<Stats> {
  const stats: Stats = {
    dryRun: cfg.dryRun,
    foldersWalked: 0,
    filesSeen: 0,
    indexed: 0,
    chunks: 0,
    skippedKeyword: 0,
    skippedFoldersNoDept: 0,
  };

  log.info(cfg.dryRun ? "Starting sync (DRY RUN — no reads/writes)" : "Starting sync", {
    includedFolders: cfg.includedFolderIds.length,
    excludedFolders: cfg.excludedFolderIds.size,
  });

  const supabase = createClient(cfg.supabaseUrl, cfg.serviceRoleKey, {
    auth: { persistSession: false },
  });

  // Resolve department slug -> id once.
  const { data: deptRows, error: deptErr } = await supabase
    .from("departments")
    .select("id, slug");
  if (deptErr) throw new Error(`Could not load departments: ${deptErr.message}`);
  const slugToId = new Map<string, string>(
    (deptRows ?? []).map((d: { id: string; slug: string }) => [d.slug, d.id]),
  );

  const token = await getAccessToken(cfg.serviceAccount, cfg.impersonatedUser);

  for (const rootId of cfg.includedFolderIds) {
    const slug = cfg.folderDepartmentMap[rootId];
    const deptId = slug ? slugToId.get(slug) : undefined;
    if (!slug || !deptId) {
      log.warn("Skipping included folder with no department mapping", {
        folderId: rootId,
        slug: slug ?? null,
      });
      stats.skippedFoldersNoDept++;
      continue;
    }
    await walk(supabase, cfg, token, rootId, rootId, deptId, slug, stats);
  }

  return stats;
}

async function walk(
  supabase: ReturnType<typeof createClient>,
  cfg: SyncConfig,
  token: string,
  folderId: string,
  folderPath: string,
  deptId: string,
  deptSlug: string,
  stats: Stats,
) {
  if (isExcludedFolder(folderId, cfg.excludedFolderIds)) {
    log.info("Skipping excluded folder", { folderId });
    return;
  }
  stats.foldersWalked++;

  const children = await listChildren(token, folderId);
  for (const child of children) {
    if (child.mimeType === FOLDER_MIME) {
      if (isExcludedFolder(child.id, cfg.excludedFolderIds)) {
        log.info("Skipping excluded folder", { folderId: child.id });
        continue;
      }
      await walk(
        supabase,
        cfg,
        token,
        child.id,
        `${folderPath} / ${child.name}`,
        deptId,
        deptSlug,
        stats,
      );
    } else {
      await handleFile(supabase, cfg, token, child, folderPath, deptId, deptSlug, stats);
    }
  }
}

async function handleFile(
  supabase: ReturnType<typeof createClient>,
  cfg: SyncConfig,
  token: string,
  file: DriveFile,
  folderPath: string,
  deptId: string,
  deptSlug: string,
  stats: Stats,
) {
  stats.filesSeen++;

  // (1) Keyword filter on the file NAME — before opening anything.
  if (matchesExclusionKeyword(file.name, cfg.exclusionKeywords)) {
    log.skippedKeyword(file.name);
    stats.skippedKeyword++;
    return;
  }

  const isSheet = file.mimeType === SHEET_MIME;

  // (2) DRY RUN: report what we WOULD index and stop. No content, no writes.
  if (cfg.dryRun) {
    log.info("[would-index]", {
      name: file.name,
      folder: folderPath,
      department: deptSlug,
      type: isSheet ? "sheet" : "file",
    });
    stats.indexed++;
    return;
  }

  // (3) For sheets, check tab NAMES against the keyword filter before reading
  // any cell values. Any match skips the entire file.
  let tabNames: string[] = [];
  if (isSheet) {
    tabNames = await getTabNames(token, file.id);
    if (tabNames.some((t) => matchesExclusionKeyword(t, cfg.exclusionKeywords))) {
      log.skippedKeyword(file.name);
      stats.skippedKeyword++;
      return;
    }
  }

  // (4) Upsert the document row.
  const { data: doc, error: upErr } = await supabase
    .from("documents")
    .upsert(
      {
        drive_file_id: file.id,
        name: file.name,
        folder_path: folderPath,
        owner_email: file.owners?.[0]?.emailAddress ?? null,
        department_id: deptId,
        last_modified: file.modifiedTime ?? null,
        drive_url: file.webViewLink ?? null,
        indexed_at: new Date().toISOString(),
      },
      { onConflict: "drive_file_id" },
    )
    .select("id")
    .single();

  if (upErr || !doc) {
    log.warn("Upsert failed for document", { name: file.name, message: upErr?.message });
    return;
  }
  const documentId = (doc as { id: string }).id;
  stats.indexed++;

  // Replace any prior chunks for this document (handles edits/re-syncs).
  await supabase.from("document_chunks").delete().eq("document_id", documentId);

  // (5) Sheets: pull values and chunk. Non-sheet files are name-searchable only.
  if (isSheet && tabNames.length > 0) {
    const tabs = await getTabValues(token, file.id, tabNames);
    const rowsToInsert: Array<{ document_id: string; tab_name: string; content: string }> = [];

    for (const tab of tabs) {
      for (const content of buildChunks(tab.rows, cfg.rowsPerChunk)) {
        rowsToInsert.push({ document_id: documentId, tab_name: tab.tabName, content });
      }
    }

    for (let i = 0; i < rowsToInsert.length; i += CHUNK_INSERT_BATCH) {
      const batch = rowsToInsert.slice(i, i + CHUNK_INSERT_BATCH);
      const { error: insErr } = await supabase.from("document_chunks").insert(batch);
      if (insErr) {
        log.warn("Chunk insert failed", { name: file.name, message: insErr.message });
      } else {
        stats.chunks += batch.length;
      }
    }
  }
}

/**
 * Chunking strategy: group `rowsPerChunk` spreadsheet rows into one chunk.
 *
 * Tradeoff — default is per-row (rowsPerChunk = 1): snippets are precise and
 * each search hit maps to a single row, but a large sheet produces many rows
 * in document_chunks. Increasing rowsPerChunk yields fewer, larger chunks with
 * more surrounding context per snippet, at the cost of coarser hit locality.
 * Cells within a row are joined by " | "; rows within a chunk by newlines.
 * Fully-empty rows and empty chunks are dropped.
 */
function buildChunks(rows: string[][], rowsPerChunk: number): string[] {
  const nonEmpty = rows.filter((r) => r.some((c) => c.trim() !== ""));
  const chunks: string[] = [];
  for (let i = 0; i < nonEmpty.length; i += rowsPerChunk) {
    const content = nonEmpty
      .slice(i, i + rowsPerChunk)
      .map((r) => r.map((c) => c.trim()).filter(Boolean).join(" | "))
      .filter(Boolean)
      .join("\n")
      .trim();
    if (content) chunks.push(content);
  }
  return chunks;
}

function json(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}
