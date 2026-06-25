import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./AuthProvider";
import LoginPage from "./LoginPage";
import RequestAccessPage from "./RequestAccessPage";
import HomePage from "@/pages/HomePage";
import DepartmentPage from "@/pages/DepartmentPage";

/**
 * Decides what an authenticated/unauthenticated user sees, based on the
 * resolved access status from AuthProvider:
 *
 *   loading         -> spinner
 *   unauthenticated -> LoginPage
 *   wrong-domain    -> LoginPage (with a "not a Caley account" message)
 *   no-access       -> RequestAccessPage (mapped to no department yet)
 *   ok              -> HomePage
 */
export default function AuthGate() {
  const { status } = useAuth();

  switch (status) {
    case "loading":
      return <FullScreenSpinner />;
    case "unauthenticated":
      return <LoginPage />;
    case "wrong-domain":
      return <LoginPage wrongDomain />;
    case "no-access":
      return <RequestAccessPage />;
    case "ok":
      return (
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/dept/:slug" element={<DepartmentPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      );
  }
}

function FullScreenSpinner() {
  return (
    <div className="min-h-full grid place-items-center bg-caley-bg">
      <div
        className="h-8 w-8 animate-spin rounded-full border-2 border-caley-border border-t-caley-blue"
        role="status"
        aria-label="Loading"
      />
    </div>
  );
}
