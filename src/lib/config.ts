/**
 * App-level config. Not secret — safe to ship to the client.
 *
 * Domain restriction is enforced in THREE places (defense in depth):
 *   1. Google OAuth consent screen set to "Internal" (Google side).
 *   2. The Supabase Auth Google provider's allowed domain (server side).
 *   3. A post-login check here that signs out any non-matching email.
 */
export const ALLOWED_DOMAIN = "caleyinsurance.com";

/** True if an email belongs to the allowed workspace domain. */
export function isAllowedDomain(email: string | undefined | null): boolean {
  if (!email) return false;
  return email.toLowerCase().endsWith(`@${ALLOWED_DOMAIN}`);
}
