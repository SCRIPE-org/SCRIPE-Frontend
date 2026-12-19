import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useState,
  type ReactNode,
} from "react";

export type Theme = "dark" | "light" | "system";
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

export function isTheme(value: string | null): value is Theme {
  return value === "light" || value === "dark" || value === "system";
}

type Props = { children: ReactNode; nonce?: string };

export function PreviewThemeProvider(props: Props) {
  const [theme, update] = useState<Theme>("system");
  const setTheme = useCallback((value: string) => {
    if (isTheme(value)) update(value);
  }, []);
  return <ThemeSurface {...props} theme={theme} setTheme={setTheme} />;
}

export function ThemeSurface({
  theme,
  setTheme,
  children,
  nonce,
}: Props & Pick<ThemeState, "theme" | "setTheme">) {
  const [media] = useState(() => window.matchMedia?.("(prefers-color-scheme: dark)"));
  const [dark, setDark] = useState(() => !!media?.matches);
  const resolvedTheme = theme === "system" ? (dark ? "dark" : "light") : theme;

  useEffect(() => {
    const onMedia = () => setDark(!!media?.matches);
    media?.addEventListener("change", onMedia);
    onMedia();
    return () => media?.removeEventListener("change", onMedia);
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
