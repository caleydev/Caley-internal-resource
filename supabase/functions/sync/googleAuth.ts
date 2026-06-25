// ----------------------------------------------------------------------------
// Google service-account auth with domain-wide delegation.
//
// Mints a short-lived OAuth access token by signing a JWT (RS256) with the
// service-account private key and exchanging it at Google's token endpoint.
// READ-ONLY scopes only. The minted token is NEVER logged.
// ----------------------------------------------------------------------------

import type { ServiceAccount } from "./config.ts";

const SCOPES = [
  "https://www.googleapis.com/auth/drive.readonly",
  "https://www.googleapis.com/auth/spreadsheets.readonly",
].join(" ");

function base64url(bytes: Uint8Array): string {
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function base64urlString(s: string): string {
  return base64url(new TextEncoder().encode(s));
}

/** Convert a PEM PKCS#8 private key to an ArrayBuffer of DER bytes. */
function pemToDer(pem: string): ArrayBuffer {
  const body = pem
    .replace(/-----BEGIN [^-]+-----/g, "")
    .replace(/-----END [^-]+-----/g, "")
    .replace(/\s+/g, "");
  const raw = atob(body);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out.buffer;
}

async function sign(input: string, privateKeyPem: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "pkcs8",
    pemToDer(privateKeyPem),
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign(
    "RSASSA-PKCS1-v1_5",
    key,
    new TextEncoder().encode(input),
  );
  return base64url(new Uint8Array(sig));
}

/**
 * Returns a read-only access token, impersonating `subject` (an admin user in
 * the workspace) via domain-wide delegation.
 */
export async function getAccessToken(
  sa: ServiceAccount,
  subject: string,
): Promise<string> {
  const tokenUri = sa.token_uri ?? "https://oauth2.googleapis.com/token";
  const now = Math.floor(Date.now() / 1000);

  const header = base64urlString(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claims = base64urlString(
    JSON.stringify({
      iss: sa.client_email,
      sub: subject, // domain-wide delegation: act as this user
      scope: SCOPES,
      aud: tokenUri,
      iat: now,
      exp: now + 3600,
    }),
  );
  const unsigned = `${header}.${claims}`;
  const signature = await sign(unsigned, sa.private_key);
  const assertion = `${unsigned}.${signature}`;

  const res = await fetch(tokenUri, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
  });

  if (!res.ok) {
    // Body may contain an error description but never the token — safe-ish, but
    // keep it terse to avoid echoing anything sensitive.
    throw new Error(`Token exchange failed: ${res.status}`);
  }
  const json = (await res.json()) as { access_token?: string };
  if (!json.access_token) throw new Error("Token exchange returned no access_token");
  return json.access_token;
}
