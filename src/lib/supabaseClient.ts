import { createClient } from "@supabase/supabase-js";

/**
 * Browser Supabase client. Uses the PUBLIC anon key only — never the service
 * role key (that lives server-side in the sync Edge Function). All data access
 * through this client is gated by Row Level Security on the caller's session.
 */
const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!url || !anonKey) {
  // Fail loudly in dev rather than silently pointing at nothing.
  throw new Error(
    "Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY. Copy .env.example to .env and fill them in.",
  );
}

export const supabase = createClient(url, anonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});
