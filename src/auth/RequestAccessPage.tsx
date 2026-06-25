import { useAuth } from "./AuthProvider";

export default function RequestAccessPage() {
  const { email, signOut, refreshDepartments } = useAuth();

  return (
    <div className="min-h-full grid place-items-center bg-caley-bg px-6">
      <div className="w-full max-w-md rounded-2xl border border-caley-border bg-caley-surface p-8 shadow-sm text-center">
        <div className="mx-auto mb-5 grid h-12 w-12 place-items-center rounded-full bg-caley-blue/10 text-caley-blue">
          {/* lock icon */}
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <rect x="4" y="10" width="16" height="10" rx="2" stroke="currentColor" strokeWidth="2" />
            <path d="M8 10V7a4 4 0 1 1 8 0v3" stroke="currentColor" strokeWidth="2" />
          </svg>
        </div>

        <h1 className="text-lg font-semibold text-caley-navy">
          Access not set up yet
        </h1>
        <p className="mt-2 text-sm text-caley-muted">
          You're signed in as{" "}
          <span className="font-medium text-caley-ink">{email}</span>, but your
          account isn't mapped to a department yet — so there's nothing to show.
        </p>
        <p className="mt-3 text-sm text-caley-muted">
          Ask an administrator to add you to your department(s) in the Resource
          Hub. Once they do, click refresh below.
        </p>

        <div className="mt-6 flex items-center justify-center gap-3">
          <button
            onClick={() => void refreshDepartments()}
            className="rounded-full bg-caley-blue px-5 py-2.5 text-sm font-medium text-white transition hover:bg-caley-blue-dark"
          >
            Refresh access
          </button>
          <button
            onClick={() => void signOut()}
            className="rounded-full border border-caley-border px-5 py-2.5 text-sm font-medium text-caley-navy transition hover:bg-caley-bg"
          >
            Sign out
          </button>
        </div>
      </div>
    </div>
  );
}
