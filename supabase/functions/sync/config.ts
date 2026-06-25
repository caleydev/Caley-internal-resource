// ----------------------------------------------------------------------------
// Environment / config loading for the sync function.
// All secrets come from Deno.env (set via `supabase secrets set ...`).
// Nothing here is ever logged.
// ----------------------------------------------------------------------------

export interface SyncConfig {
  supabaseUrl: string;
  serviceRoleKey: string;
  serviceAccount: ServiceAccount;
  impersonatedUser: string;
  includedFolderIds: string[];
  excludedFolderIds: Set<string>;
  exclusionKeywords: string[]; // lower-cased
  folderDepartmentMap: Record<string, string>; // folderId -> department slug
  rowsPerChunk: number;
  dryRun: boolean;
}

export interface ServiceAccount {
  client_email: string;
  private_key: string;
  token_uri?: string;
}

function required(name: string): string {
  const v = Deno.env.get(name);
  if (!v || v.trim() === "") {
    throw new Error(`Missing required env var: ${name}`);
  }
  return v;
}

function list(name: string): string[] {
  return (Deno.env.get(name) ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

const DEFAULT_KEYWORDS = [
  "password",
  "credential",
  "secret",
  "key",
  "pin",
  "ssn",
  "banking",
  "routing",
];

export function loadConfig(): SyncConfig {
  const saRaw = required("GOOGLE_SERVICE_ACCOUNT_JSON");
  let serviceAccount: ServiceAccount;
  try {
    serviceAccount = JSON.parse(saRaw);
  } catch {
    throw new Error("GOOGLE_SERVICE_ACCOUNT_JSON is not valid JSON");
  }
  if (!serviceAccount.client_email || !serviceAccount.private_key) {
    throw new Error("GOOGLE_SERVICE_ACCOUNT_JSON missing client_email/private_key");
  }

  const folderDepartmentMap: Record<string, string> = JSON.parse(
    Deno.env.get("FOLDER_DEPARTMENT_MAP") ?? "{}",
  );

  const keywordsEnv = list("EXCLUSION_KEYWORDS");
  const exclusionKeywords = (keywordsEnv.length ? keywordsEnv : DEFAULT_KEYWORDS).map(
    (k) => k.toLowerCase(),
  );

  const rowsPerChunk = Math.max(1, Number(Deno.env.get("ROWS_PER_CHUNK") ?? "1") || 1);

  return {
    supabaseUrl: required("SUPABASE_URL"),
    serviceRoleKey: required("SUPABASE_SERVICE_ROLE_KEY"),
    serviceAccount,
    impersonatedUser: required("GOOGLE_IMPERSONATED_USER"),
    includedFolderIds: list("INCLUDED_FOLDER_IDS"),
    excludedFolderIds: new Set(list("EXCLUDED_FOLDER_IDS")),
    exclusionKeywords,
    folderDepartmentMap,
    rowsPerChunk,
    dryRun: (Deno.env.get("DRY_RUN") ?? "true").toLowerCase() === "true",
  };
}
