// ----------------------------------------------------------------------------
// Safe logging.
//
// HARD RULE: never log OAuth tokens, API keys, the service-account JSON, or
// full file contents. These helpers exist so the rest of the code logs only
// non-sensitive metadata (file names, folders, department tags, counts).
// Don't add a helper that takes "content" or "token".
// ----------------------------------------------------------------------------

export function info(message: string, fields?: Record<string, unknown>) {
  console.log(format("INFO", message, fields));
}

export function warn(message: string, fields?: Record<string, unknown>) {
  console.warn(format("WARN", message, fields));
}

export function error(message: string, fields?: Record<string, unknown>) {
  console.error(format("ERROR", message, fields));
}

/** Logged when a file is skipped by the keyword filter. Filename only. */
export function skippedKeyword(fileName: string) {
  console.log(`${fileName} skipped: matched exclusion keyword`);
}

function format(level: string, message: string, fields?: Record<string, unknown>) {
  if (!fields || Object.keys(fields).length === 0) return `[${level}] ${message}`;
  return `[${level}] ${message} ${JSON.stringify(fields)}`;
}
