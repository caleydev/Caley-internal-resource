import { Link } from "react-router-dom";
import { useAuth } from "@/auth/AuthProvider";

export default function AppHeader() {
  const { email, signOut } = useAuth();
  return (
    <header className="border-b border-caley-border bg-caley-surface">
      <div className="mx-auto max-w-5xl px-6 py-4 flex items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-1.5">
          <span className="text-xl font-bold tracking-tight text-caley-navy">CALEY</span>
          <span className="text-xl font-bold tracking-tight text-caley-blue">
            Resource Hub
          </span>
        </Link>
        <div className="flex items-center gap-3 text-sm">
          <span className="hidden text-caley-muted sm:inline">{email}</span>
          <button
            onClick={() => void signOut()}
            className="rounded-full border border-caley-border px-4 py-1.5 font-medium text-caley-navy transition hover:bg-caley-bg"
          >
            Sign out
          </button>
        </div>
      </div>
    </header>
  );
}
