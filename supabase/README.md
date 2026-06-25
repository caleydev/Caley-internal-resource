# Supabase backend

> Nothing here is applied automatically. Migrations are run **only** when you
> explicitly choose to (Supabase SQL editor, or `supabase db push` with the CLI).

## Apply order

1. `migrations/0001_schema.sql` — tables, columns, indexes
2. `migrations/0002_rls.sql` — RLS helper function + policies
3. `migrations/0003_search_rpc.sql` — `search_documents()` RPC
4. `seed/departments.sql` — the five departments (and a template for mapping
   users to departments)

## Access control summary

- Reads of `documents` / `document_chunks` are filtered by the caller's
  department(s) via RLS (`current_user_department_ids()` → looks up
  `auth.email()` in `user_departments`).
- App users get **no** insert/update/delete on `documents`/`document_chunks`.
  All writes come from the sync Edge Function using the `service_role` key,
  which bypasses RLS.
- A user with no `user_departments` row sees nothing — the frontend turns that
  into a "request access" screen (Phase 3).

## Coming later

- `functions/sync/` — the Drive/Sheets sync Edge Function (Phase 4).
