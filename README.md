# Caley Resource Hub

Internal search + resource directory for Caley Insurance staff. Search Google
Drive file names and the contents of Google Sheets tabs, browse a curated,
department-tagged directory, and see only what your department is allowed to see.

> **Standalone tool.** This is **not** part of the Caley Management Suite. It has
> its own git repo, its own Supabase project, and its own deployment target.

## Security model (non-negotiable)

- **Read-only Google scopes only:** `drive.readonly`, `spreadsheets.readonly`.
  Write scopes are never requested.
- **Allowlist sync.** Only folder IDs in `INCLUDED_FOLDER_IDS` are walked.
  Folders in `EXCLUDED_FOLDER_IDS` are never walked, even if nested inside an
  included folder.
- **Keyword exclusion before reading.** Before any file content is opened, the
  file name and each sheet tab name are checked against `EXCLUSION_KEYWORDS`
  (default: `password, credential, secret, key, pin, ssn, banking, routing`). A
  match means the file is skipped entirely — not indexed, content never read,
  and only `"<filename> skipped: matched exclusion keyword"` is logged.
- **Server-side department filtering.** Every indexed row carries a `department`
  tag. Search results and directory listings are filtered by Row Level Security
  against the logged-in user's department(s) — never client-side hiding alone.
- **Secrets from env only.** No secret is ever hardcoded or committed. Tokens,
  API keys, and full file contents are never logged.

---

## Tech stack

| Layer    | Choice                                                        |
| -------- | ------------------------------------------------------------- |
| Frontend | React 18 + Vite + TypeScript + Tailwind CSS                   |
| Backend  | Supabase (Postgres + Edge Functions + Auth)                  |
| Auth     | Supabase Auth, Google OAuth, restricted to `caleyinsurance.com` |
| Sync     | Supabase Edge Function → Google Drive API v3 + Sheets API v4 (read-only) |
| Hosting  | Frontend on Vercel; backend on Supabase                       |

---

## Local development

```bash
npm install
cp .env.example .env   # then fill in real values
npm run dev            # http://localhost:5173
```

> Phase 1 ships a branded placeholder UI so the project builds and runs. Search,
> auth, and live department counts arrive in later phases.

---

## Manual setup (do these yourself — the app provisions nothing)

These steps create the external accounts and credentials the app needs. Nothing
here is automated; follow them by hand when you're ready.

### 1. Create the Supabase project

1. Go to <https://supabase.com/dashboard> → **New project**.
2. Pick an organization, name it (e.g. `caley-resource-hub`), set a strong DB
   password, choose a region close to your staff.
3. Once created, open **Project Settings → API** and copy:
   - **Project URL** → `VITE_SUPABASE_URL` and `SUPABASE_URL`
   - **anon / public** key → `VITE_SUPABASE_ANON_KEY`
   - **service_role** key → `SUPABASE_SERVICE_ROLE_KEY` (server-side only,
     never in the frontend)

> Do not run any migrations yet — the schema lands in Phase 2 and you will be
> asked before anything is applied to the project.

### 2. Enable the Google Cloud APIs

1. Go to <https://console.cloud.google.com/> and create (or select) a project.
2. **APIs & Services → Library**, enable:
   - **Google Drive API**
   - **Google Sheets API**

### 3. Configure the OAuth consent screen (for staff sign-in)

1. **APIs & Services → OAuth consent screen**.
2. User type: **Internal** (this restricts sign-in to your Workspace org).
3. Fill in app name (`Caley Resource Hub`), support email, developer email.
4. Scopes: for sign-in you only need the basic profile/email scopes. (The sync
   uses a service account — see step 5 — not this consent screen.)

### 4. Create the OAuth client for Supabase Auth

1. **APIs & Services → Credentials → Create credentials → OAuth client ID**.
2. Application type: **Web application**.
3. Authorized redirect URI: your Supabase callback,
   `https://<your-project-ref>.supabase.co/auth/v1/callback`.
4. Copy the **Client ID** and **Client secret**.
5. In Supabase: **Authentication → Providers → Google**, enable it, paste the
   Client ID and secret. Set **Authorized domain / hosted domain** to
   `caleyinsurance.com` so only Caley accounts can sign in.

### 5. Create the service account for the sync (domain-wide delegation)

The background sync authenticates as its own robot account, not a person.

1. **APIs & Services → Credentials → Create credentials → Service account**.
2. Name it (e.g. `caley-resource-sync`), create it. No project roles needed.
3. Open the service account → **Keys → Add key → JSON**. Download the JSON.
   This becomes `GOOGLE_SERVICE_ACCOUNT_JSON` (set as a Supabase secret, not in
   the frontend, never committed).
4. On the service account, note its **Client ID** (a long number) and enable
   **domain-wide delegation**.
5. In **Google Admin console** (<https://admin.google.com>) →
   **Security → Access and data control → API controls → Domain-wide delegation**:
   - Add the service account Client ID.
   - Scopes (read-only only):
     `https://www.googleapis.com/auth/drive.readonly,https://www.googleapis.com/auth/spreadsheets.readonly`
6. The sync impersonates an admin user in the domain to read shared Drives;
   set that user when the sync function is configured (Phase 4).

### 6. Fill in environment variables

Copy `.env.example` to `.env` and fill in the values gathered above. Server
secrets (service role key, service account JSON, folder IDs) are set as Supabase
Edge Function secrets in Phase 4 rather than shipped to the browser.

---

## Project structure

```
caley-resource-hub/
├── src/                    React + Vite + TS frontend
│   ├── lib/                supabaseClient, shared types
│   ├── auth/               (Phase 3) AuthProvider, LoginPage, RequestAccess
│   ├── components/         (Phase 6) SearchBar, SearchResults, DepartmentGrid
│   └── pages/              (Phase 6) HomePage, DepartmentPage
└── supabase/               (Phase 2+) backend — NOT auto-provisioned
    ├── migrations/         schema, RLS, search RPC
    ├── seed/               departments + folder→department map
    └── functions/sync/     Drive/Sheets walk + upsert (+ DRY_RUN)
```

---

## Deployment

> Documentation only. Nothing here runs automatically. Do the steps in order,
> and **run the sync in DRY_RUN against real folders before any real content is
> pulled in.**

### Order of operations

1. Apply the database schema (Supabase).
2. Configure the Google Auth provider (one-time, see manual setup §3–4).
3. Deploy the sync Edge Function + set its secrets (still `DRY_RUN=true`).
4. Deploy the frontend (Vercel).
5. Dry-run the sync, review the `[would-index]` log, then flip `DRY_RUN=false`.
6. (Optional) Schedule the sync to run periodically.

### 1. Database — apply migrations + seed

Using the Supabase SQL editor (paste each file) **or** the CLI:

```bash
supabase link --project-ref <your-project-ref>
supabase db push            # applies supabase/migrations/* in order
# then run the seed once (SQL editor, or psql):
#   supabase/seed/departments.sql
```

Map your users to departments (admin task — see `supabase/seed/departments.sql`
for the template). Without a mapping, a user sees the "request access" screen.

### 2. Sync Edge Function — deploy + secrets

```bash
supabase functions deploy sync

supabase secrets set \
  SUPABASE_URL='https://<ref>.supabase.co' \
  SUPABASE_SERVICE_ROLE_KEY='...' \
  GOOGLE_SERVICE_ACCOUNT_JSON='{...}' \
  GOOGLE_IMPERSONATED_USER='admin@caleyinsurance.com' \
  INCLUDED_FOLDER_IDS='id1,id2' \
  EXCLUDED_FOLDER_IDS='id3' \
  FOLDER_DEPARTMENT_MAP='{"id1":"health","id2":"accounting"}' \
  EXCLUSION_KEYWORDS='password,credential,secret,key,pin,ssn,banking,routing' \
  ROWS_PER_CHUNK='1' \
  DRY_RUN='true'
```

Dry-run and inspect the logs before indexing real content:

```bash
curl -X POST 'https://<ref>.supabase.co/functions/v1/sync' \
  -H "Authorization: Bearer <service-role-key>"
# review [would-index] lines, then:
supabase secrets set DRY_RUN='false'
# re-invoke to index for real.
```

### 3. Schedule the sync (optional)

Use Supabase's scheduled functions / `pg_cron` + `pg_net`, or any external cron,
to POST to the function URL on a cadence (e.g. nightly). Keep the service-role
key in the scheduler's secret store — never in the repo.

### 4. Frontend — Vercel

1. Push this repo to GitHub (already at `caleydev/Caley-internal-resource`).
2. In Vercel: **Add New → Project → Import** this repo.
3. Framework preset: **Vite** (auto-detected; `vercel.json` is included).
   Build command `npm run build`, output `dist`.
4. **Environment Variables** (Project Settings → Environment Variables) — set
   only the public ones:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`

   Do **not** put the service-role key or any Google secret in Vercel — those
   live only as Supabase function secrets.
5. Deploy. `vercel.json` rewrites all routes to `index.html` so client-side
   routes (`/dept/:slug`) deep-link correctly.
6. Add the Vercel domain to the Supabase Auth **redirect URLs**
   (Authentication → URL Configuration) so the OAuth round-trip returns to it.

---

## Build phases

1. **Scaffold** ← _this commit_ — repo, `.env.example`, README.
2. **Database schema** — tables, indexes, RLS, search RPC.
3. **Auth** — Google OAuth (domain-restricted) + request-access screen.
4. **Sync Edge Function** — allowlist walk, keyword filter, DRY_RUN mode.
5. **Search** — full-text RPC filtered by department.
6. **Frontend** — search UI + department grid with live counts.
7. **Deployment** ← _this commit_ — Vercel (frontend) + Supabase (backend)
   steps documented above; nothing deployed without sign-off.
