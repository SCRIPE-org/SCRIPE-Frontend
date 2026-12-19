import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useState,
  type ReactNode,
} from "react";
import { STORAGE_KEYS } from "@core/config/storage-keys";

type Theme = "dark" | "light" | "system";
type ThemeState = {
  theme: Theme;
  resolvedTheme: "dark" | "light";
  setTheme: (value: string) => void;
};

const ThemeContext = createContext<ThemeState>({
  theme: "system",
  resolvedTheme: "light",
  setTheme: () => {},
});

export function useTheme() {
  return useContext(ThemeContext);
}

function isTheme(value: string | null): value is Theme {
  return value === "light" || value === "dark" || value === "system";
}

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
  const [media] = useState(() => window.matchMedia?.("(prefers-color-scheme: dark)"));
  const [dark, setDark] = useState(() => !!media?.matches);
  const resolvedTheme = theme === "system" ? (dark ? "dark" : "light") : theme;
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
    const onMedia = () => setDark(!!media?.matches);
    const onStorage = (event: StorageEvent) => {
      if (event.key === "theme" || event.key === null) {
        update(isTheme(event.newValue) ? event.newValue : "system");
      }
    };
    media?.addEventListener("change", onMedia);
    onMedia();
    window.addEventListener("storage", onStorage);
    return () => {
      media?.removeEventListener("change", onMedia);
      window.removeEventListener("storage", onStorage);
    };
  }, [media]);

  useLayoutEffect(() => {
    const root = document.documentElement;
    if (root.classList.contains(resolvedTheme) && root.style.colorScheme === resolvedTheme) return;
    const style = document.createElement("style");
    if (nonce) style.nonce = nonce;
    style.textContent = "*,*::before,*::after{transition:none!important}";
    document.head.append(style);
    root.classList.remove("dark", "light");
    root.classList.add(resolvedTheme);
    root.style.colorScheme = resolvedTheme;
    // Flush the class change before re-enabling transitions.
    void getComputedStyle(root).color;
    style.remove();
  }, [resolvedTheme, nonce]);

  return (
    <ThemeContext.Provider value={{ theme, resolvedTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}
