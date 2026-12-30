import { useCallback, useState, useEffect, type ReactNode } from "react";
import { LEGACY_STORAGE_KEYS, STORAGE_KEYS } from "@core/config/storage-keys";
import {
  readInitialThemeFromStorage,
  readPersonalThemeFromStorage,
  writePersonalThemeToStorage,
} from "@core/common/theme-storage";
import { ThemeSurface, isTheme } from "./theme-surface";
export { useTheme } from "./theme-surface";

// The nonce-bearing document bootstrap owns first paint. React only manages
// changes after mount, including cross-tab and operating-system updates.
export function ThemeProvider({ children, nonce }: { children: ReactNode; nonce?: string }) {
  const [theme, update] = useState(readInitialThemeFromStorage);
  const setTheme = useCallback((value: string) => {
    if (!isTheme(value)) return;
    update(value);
    writePersonalThemeToStorage(value);
  }, []);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === LEGACY_STORAGE_KEYS.THEME) {
        if (isTheme(event.newValue)) {
          writePersonalThemeToStorage(event.newValue);
          update(event.newValue);
        } else {
          update(readInitialThemeFromStorage());
        }
        return;
      }
      if (event.key === STORAGE_KEYS.THEME || event.key === null) {
        update(isTheme(event.newValue) ? event.newValue : readInitialThemeFromStorage());
        return;
      }
      if (event.key === STORAGE_KEYS.PREF_THEME) {
        if (!readPersonalThemeFromStorage()) {
          update(isTheme(event.newValue) ? event.newValue : "system");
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
