import { useCallback, useState, useEffect, type ReactNode } from "react";
import { STORAGE_KEYS } from "@core/config/storage-keys";
import { ThemeSurface, isTheme, type Theme } from "./theme-surface";
export { useTheme } from "./theme-surface";

function initialTheme(): Theme {
  try {
    const stored = localStorage.getItem("theme");
    if (isTheme(stored)) return stored;
    const tenant = localStorage.getItem(STORAGE_KEYS.PREF_THEME);
    if (isTheme(tenant)) return tenant;
  } catch {
    // Restricted storage still permits in-memory changes.
  }
  return "system";
}

// The nonce-bearing document bootstrap owns first paint. React only manages
// changes after mount, including cross-tab and operating-system updates.
export function ThemeProvider({ children, nonce }: { children: ReactNode; nonce?: string }) {
  const [theme, update] = useState(initialTheme);
  const setTheme = useCallback((value: string) => {
    if (!isTheme(value)) return;
    update(value);
    try {
      localStorage.setItem("theme", value);
    } catch {
      // Keep the selected theme in memory.
    }
  }, []);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === "theme" || event.key === null) {
        update(isTheme(event.newValue) ? event.newValue : initialTheme());
        return;
      }
      if (event.key === STORAGE_KEYS.PREF_THEME) {
        try {
          if (!isTheme(window.localStorage.getItem("theme"))) {
            update(isTheme(event.newValue) ? event.newValue : "system");
          }
        } catch {
          // Ignore storage access errors in restricted contexts.
        }
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);
  return (
    <ThemeSurface theme={theme} setTheme={setTheme} nonce={nonce}>
      {children}
    </ThemeSurface>
  );
}
