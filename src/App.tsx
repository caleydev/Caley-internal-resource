import { BrowserRouter } from "react-router-dom";
import { AuthProvider } from "./auth/AuthProvider";
import AuthGate from "./auth/AuthGate";

/**
 * Root: router → auth/session context → gate. AuthGate routes between
 * login / request-access / the authenticated app based on access status.
 */
export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AuthGate />
      </AuthProvider>
    </BrowserRouter>
  );
}
