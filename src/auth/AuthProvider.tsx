import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabaseClient";
import { ALLOWED_DOMAIN, isAllowedDomain } from "@/lib/config";
import type { Department } from "@/lib/types";

type AccessStatus =
  | "loading" // still resolving session and/or departments
  | "unauthenticated" // no session
  | "wrong-domain" // signed in with a non-Caley account (then signed out)
  | "no-access" // signed in, but no department mapping yet
  | "ok"; // signed in and mapped to >=1 department

interface AuthContextValue {
  session: Session | null;
  email: string | null;
  departments: Department[];
  status: AccessStatus;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  refreshDepartments: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [sessionResolved, setSessionResolved] = useState(false);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [departmentsResolved, setDepartmentsResolved] = useState(false);
  const [wrongDomain, setWrongDomain] = useState(false);

  // Pull the caller's department mappings. RLS already restricts this to the
  // current user's own rows, so no email filter is needed client-side.
  async function loadDepartments() {
    setDepartmentsResolved(false);
    const { data, error } = await supabase
      .from("user_departments")
      .select("departments(id, name, slug)");

    if (error) {
      // Don't leak details; surface as "no access" so the user sees the
      // request-access screen rather than a broken state.
      console.error("Failed to load departments:", error.message);
      setDepartments([]);
    } else {
      // The embedded relation may come back as a single object or an array
      // depending on inference; normalize both into Department[].
      const rows = (data ?? []) as unknown as Array<{
        departments: Department | Department[] | null;
      }>;
      const depts = rows.flatMap((row) => {
        const d = row.departments;
        if (!d) return [];
        return Array.isArray(d) ? d : [d];
      });
      setDepartments(depts);
    }
    setDepartmentsResolved(true);
  }

  // Enforce the domain restriction client-side as a final guard. If a session
  // somehow belongs to another domain, sign it out immediately.
  async function enforceDomain(next: Session | null): Promise<Session | null> {
    if (next && !isAllowedDomain(next.user.email)) {
      setWrongDomain(true);
      await supabase.auth.signOut();
      return null;
    }
    setWrongDomain(false);
    return next;
  }

  useEffect(() => {
    let active = true;

    supabase.auth.getSession().then(async ({ data }) => {
      const next = await enforceDomain(data.session);
      if (!active) return;
      setSession(next);
      setSessionResolved(true);
    });

    const { data: sub } = supabase.auth.onAuthStateChange(async (_event, s) => {
      const next = await enforceDomain(s);
      if (!active) return;
      setSession(next);
      setSessionResolved(true);
      // Reset department state so it re-resolves for the new session.
      setDepartments([]);
      setDepartmentsResolved(false);
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  // Once we have a session, resolve departments.
  useEffect(() => {
    if (session && !departmentsResolved) {
      void loadDepartments();
    }
    if (!session) {
      setDepartments([]);
      setDepartmentsResolved(false);
    }
  }, [session, departmentsResolved]);

  const status: AccessStatus = useMemo(() => {
    if (wrongDomain) return "wrong-domain";
    if (!sessionResolved) return "loading";
    if (!session) return "unauthenticated";
    if (!departmentsResolved) return "loading";
    return departments.length > 0 ? "ok" : "no-access";
  }, [wrongDomain, sessionResolved, session, departmentsResolved, departments]);

  const value: AuthContextValue = {
    session,
    email: session?.user.email ?? null,
    departments,
    status,
    signInWithGoogle: async () => {
      setWrongDomain(false);
      await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: window.location.origin,
          // hd is a hint to Google's account picker; real enforcement is the
          // Supabase provider setting + enforceDomain() above. NOTE: login asks
          // only for identity (email/profile) — never Drive/Sheets scopes.
          queryParams: { hd: ALLOWED_DOMAIN, prompt: "select_account" },
          scopes: "email profile",
        },
      });
    },
    signOut: async () => {
      await supabase.auth.signOut();
    },
    refreshDepartments: loadDepartments,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within an AuthProvider");
  return ctx;
}
