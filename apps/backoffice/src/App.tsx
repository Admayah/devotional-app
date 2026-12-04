import { BrowserRouter, Routes, Route, Navigate, Outlet } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Dashboard } from "./routes/Dashboard.js";
import { SignIn } from "./routes/SignIn.js";
import { MagicLinkLanding } from "./routes/MagicLinkLanding.js";
import { Devotionals } from "./routes/Devotionals.js";
import { DevotionalForm } from "./routes/DevotionalForm.js";
import { Team } from "./routes/Team.js";
import { AcceptInvite } from "./routes/AcceptInvite.js";
import { getAdminToken } from "./lib/api.js";

const qc = new QueryClient({ defaultOptions: { queries: { retry: 1, staleTime: 30_000 } } });

function RequireAuth() {
  if (!getAdminToken()) return <Navigate to="/sign-in" replace />;
  return <Outlet />;
}

export function App() {
  return (
    <QueryClientProvider client={qc}>
      <BrowserRouter>
        <Routes>
          <Route path="/sign-in" element={<SignIn />} />
          <Route path="/magic-link" element={<MagicLinkLanding />} />
          <Route path="/accept-invite" element={<AcceptInvite />} />
          <Route element={<RequireAuth />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/devotionals" element={<Devotionals />} />
            <Route path="/devotionals/new" element={<DevotionalForm />} />
            <Route path="/devotionals/:id" element={<DevotionalForm />} />
            <Route path="/team" element={<Team />} />
            {import.meta.env.DEV && <Route path="/dev/ui" element={<DevUiLazy />} />}
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

import { lazy, Suspense } from "react";
const DevUiModule = lazy(() => import("./routes/DevUi.js").then((m) => ({ default: m.DevUi })));

function DevUiLazy() {
  return (
    <Suspense fallback={<div style={{ padding: "2rem", color: "var(--text-secondary)" }}>Loading gallery…</div>}>
      <DevUiModule />
    </Suspense>
  );
}
