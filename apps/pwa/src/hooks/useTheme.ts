import { useEffect } from "react";

/** Reads appearance preference from localStorage, applies data-theme to :root. */
export function useTheme() {
  useEffect(() => {
    const stored = (() => {
      try { return localStorage.getItem("appearance") ?? "system"; }
      catch { return "system"; }
    })();

    const applyTheme = (pref: string) => {
      const root = document.documentElement;
      if (pref === "light") {
        root.setAttribute("data-theme", "light");
      } else if (pref === "dark") {
        root.setAttribute("data-theme", "dark");
      } else {
        root.removeAttribute("data-theme");
      }
    };

    applyTheme(stored);

    // Listen for OS changes when in "system" mode
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const handler = () => {
      const current = (() => {
        try { return localStorage.getItem("appearance") ?? "system"; }
        catch { return "system"; }
      })();
      if (current === "system") applyTheme("system");
    };
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);
}
