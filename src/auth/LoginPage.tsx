import { useAuth } from "./AuthProvider";
import { ALLOWED_DOMAIN } from "@/lib/config";

export default function LoginPage({ wrongDomain = false }: { wrongDomain?: boolean }) {
  const { signInWithGoogle } = useAuth();

  return (
    <div className="min-h-full grid place-items-center bg-caley-bg px-6">
      <div className="w-full max-w-sm rounded-2xl border border-caley-border bg-caley-surface p-8 shadow-sm text-center">
        <div className="mb-6 flex items-center justify-center gap-1.5">
          <span className="text-xl font-bold tracking-tight text-caley-navy">
            CALEY
          </span>
          <span className="text-xl font-bold tracking-tight text-caley-blue">
            Resource Hub
          </span>
        </div>

        <h1 className="text-lg font-semibold text-caley-navy">Sign in</h1>
        <p className="mt-1 text-sm text-caley-muted">
          Use your <span className="font-medium">@{ALLOWED_DOMAIN}</span> Google
          account.
        </p>

        {wrongDomain && (
          <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            That account isn't a Caley account. Sign in with your
            @{ALLOWED_DOMAIN} email.
          </p>
        )}

        <button
          onClick={() => void signInWithGoogle()}
          className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-caley-blue px-5 py-3 font-medium text-white transition hover:bg-caley-blue-dark"
        >
          <GoogleMark />
          Continue with Google
        </button>

        <p className="mt-6 text-xs text-caley-muted">
          Caley Insurance — internal use only.
        </p>
      </div>
    </div>
  );
}

function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path
        fill="#FFC107"
        d="M43.6 20.5H42V20H24v8h11.3C33.7 32.9 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.6 6.1 29.6 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.3-.4-3.5z"
      />
      <path
        fill="#FF3D00"
        d="M6.3 14.7l6.6 4.8C14.7 16 19 13 24 13c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.6 6.1 29.6 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"
      />
      <path
        fill="#4CAF50"
        d="M24 44c5.2 0 10-2 13.6-5.2l-6.3-5.2C29.2 35 26.7 36 24 36c-5.3 0-9.7-3.1-11.3-7.6l-6.6 5.1C9.6 39.7 16.2 44 24 44z"
      />
      <path
        fill="#1976D2"
        d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4-4 5.4l6.3 5.2C41.6 35.5 44 30.2 44 24c0-1.3-.1-2.3-.4-3.5z"
      />
    </svg>
  );
}
