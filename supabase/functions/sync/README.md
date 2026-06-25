# sync — Drive/Sheets → Supabase

Walks allowlisted Google Drive folders and indexes them into `documents` /
`document_chunks`. Read-only Google access via a domain-delegated service
account. Uses the Supabase **service_role** key (bypasses RLS) for writes.

## What it does

1. Resolves department slug → id from the `departments` table.
2. Mints a read-only Google access token (scopes: `drive.readonly`,
   `spreadsheets.readonly`) by impersonating `GOOGLE_IMPERSONATED_USER`.
3. For each folder in `INCLUDED_FOLDER_IDS` (tagged via `FOLDER_DEPARTMENT_MAP`),
   recursively lists children, **never descending into `EXCLUDED_FOLDER_IDS`**.
4. Skips any file whose **name** or any **Sheets tab name** matches
   `EXCLUSION_KEYWORDS` (checked before any content is read). Logs only
   `"<filename> skipped: matched exclusion keyword"`.
5. Upserts a `documents` row per file (name-searchable). For Google Sheets,
   pulls each tab's values and writes `document_chunks` (chunking controlled by
   `ROWS_PER_CHUNK`, default per-row).

## DRY_RUN

With `DRY_RUN=true` (the default) the function **reads no file content and
writes nothing** — it only logs `[would-index]` lines with file name, folder
path, and department tag. Run this against real folders first.

> Tab-name exclusion and content chunking only happen in a real run. Dry run
> reports candidate files by Drive listing + filename filter alone.

## Run locally

```bash
# set secrets in your shell or supabase/.env.local (never commit)
supabase functions serve sync --no-verify-jwt
# then invoke:
curl -X POST http://localhost:54321/functions/v1/sync
```

## Deploy (Phase 7 — only when instructed)

```bash
supabase functions deploy sync
supabase secrets set GOOGLE_SERVICE_ACCOUNT_JSON='...' GOOGLE_IMPERSONATED_USER='...' \
  INCLUDED_FOLDER_IDS='...' EXCLUDED_FOLDER_IDS='...' \
  FOLDER_DEPARTMENT_MAP='...' EXCLUSION_KEYWORDS='...' DRY_RUN=true
```

## Files

| File            | Responsibility                                             |
| --------------- | ---------------------------------------------------------- |
| `index.ts`      | Orchestration: walk, filter, upsert, chunk, DRY_RUN, stats |
| `config.ts`     | Env parsing + validation                                   |
| `googleAuth.ts` | Service-account JWT → read-only access token               |
| `drive.ts`      | Drive v3 folder listing (no content download)              |
| `sheets.ts`     | Sheets v4 tab names + values                                |
| `filters.ts`    | Allowlist/denylist + keyword exclusion                     |
| `log.ts`        | Safe logging (never tokens/keys/content)                   |
