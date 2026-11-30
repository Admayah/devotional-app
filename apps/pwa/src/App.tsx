import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useTheme } from "./hooks/useTheme.js";

// Route components (Phase 0: stubs with correct paths)
import { Welcome } from "./routes/Welcome.js";
import { SignIn } from "./routes/SignIn.js";
import { Code } from "./routes/Code.js";
import { Today } from "./routes/Today.js";
import { Reading } from "./routes/Reading.js";
import { Bookmarks } from "./routes/Bookmarks.js";
import { Profile } from "./routes/Profile.js";
import { Streak } from "./routes/Streak.js";
import { DevUi } from "./routes/DevUi.js";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,
      retry: 1,
    },
  },
});

export function App() {
  useTheme(); // Applies data-theme attribute from profile/OS preference

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          {/* Public auth routes */}
          <Route path="/welcome" element={<Welcome />} />
          <Route path="/sign-in" element={<SignIn />} />
          <Route path="/sign-in/code" element={<Code />} />

          {/* Reader routes */}
          <Route path="/" element={<Today />} />
          <Route path="/reading/:date" element={<Reading />} />
          <Route path="/bookmarks" element={<Bookmarks />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/streak" element={<Streak />} />

          {/* Dev-only: UI component gallery */}
          {import.meta.env.DEV && (
            <Route path="/dev/ui" element={<DevUi />} />
          )}

          {/* Catch-all → today */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
