import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { LEGACY_STORAGE_KEYS, STORAGE_KEYS } from "@core/config/storage-keys";
import { PreviewThemeProvider } from "../theme-surface";
import { ThemeProvider, useTheme } from "../theme-provider";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.mocked(localStorage.getItem).mockReset();
  vi.mocked(localStorage.setItem).mockReset();
  vi.mocked(localStorage.removeItem).mockReset();
  vi.mocked(localStorage.clear).mockReset();
  document.documentElement.classList.remove("dark", "light");
  document.documentElement.style.colorScheme = "";
});

it("honors the tenant fallback, explicit choice and cross-tab changes without injecting scripts", () => {
  vi.spyOn(localStorage, "getItem").mockImplementation((key) =>
    key === STORAGE_KEYS.PREF_THEME ? "dark" : null,
  );
  const { result } = renderHook(useTheme, { wrapper: ThemeProvider });
  expect(result.current.resolvedTheme).toBe("dark");
  expect(document.body.querySelector("script")).toBeNull();
  act(() => result.current.setTheme("light"));
  expect(localStorage.setItem).toHaveBeenCalledWith(STORAGE_KEYS.THEME, "light");
  expect(localStorage.removeItem).toHaveBeenCalledWith(LEGACY_STORAGE_KEYS.THEME);
  expect(document.documentElement.style.colorScheme).toBe("light");
  act(() => {
    window.dispatchEvent(
      new StorageEvent("storage", { key: STORAGE_KEYS.THEME, newValue: "dark" }),
    );
  });
  expect(document.documentElement.classList.contains("dark")).toBe(true);
  expect(localStorage.setItem).toHaveBeenCalledTimes(1);
  expect(localStorage.setItem).toHaveBeenCalledWith(STORAGE_KEYS.THEME, "light");
});

it("migrates legacy theme key into scr_theme and handles legacy storage events", () => {
  const store = new Map<string, string>([[LEGACY_STORAGE_KEYS.THEME, "dark"]]);
  vi.spyOn(localStorage, "getItem").mockImplementation((key) => store.get(key) ?? null);
  vi.spyOn(localStorage, "setItem").mockImplementation((key, value) => {
    store.set(key, value);
  });
  vi.spyOn(localStorage, "removeItem").mockImplementation((key) => {
    store.delete(key);
  });

  const { result } = renderHook(useTheme, { wrapper: ThemeProvider });
  expect(result.current.resolvedTheme).toBe("dark");
  expect(store.get(STORAGE_KEYS.THEME)).toBe("dark");
  expect(store.has(LEGACY_STORAGE_KEYS.THEME)).toBe(false);

  act(() => {
    window.dispatchEvent(
      new StorageEvent("storage", { key: LEGACY_STORAGE_KEYS.THEME, newValue: "light" }),
    );
  });
  expect(result.current.resolvedTheme).toBe("light");
  expect(store.get(STORAGE_KEYS.THEME)).toBe("light");
  expect(store.has(LEGACY_STORAGE_KEYS.THEME)).toBe(false);

  cleanup();
  const remounted = renderHook(useTheme, { wrapper: ThemeProvider });
  expect(remounted.result.current.resolvedTheme).toBe("light");
  expect(remounted.result.current.theme).toBe("light");
});

it("follows system changes only in system mode and survives blocked storage", () => {
  const media = Object.assign(new EventTarget(), { matches: false });
  vi.stubGlobal("matchMedia", () => media);
  vi.spyOn(localStorage, "setItem").mockImplementation(() => {
    throw Error("blocked");
  });
  const { result } = renderHook(useTheme, { wrapper: ThemeProvider });
  act(() => {
    media.matches = true;
    media.dispatchEvent(new Event("change"));
  });
  expect(result.current.resolvedTheme).toBe("dark");
  act(() => result.current.setTheme("light"));
  act(() => {
    media.dispatchEvent(new Event("change"));
  });
  expect(result.current.resolvedTheme).toBe("light");
});

it("updates from PREF_THEME storage events only when personal theme is absent or invalid (M7)", () => {
  let themeVal: string | null = "invalid-garbage";
  vi.spyOn(localStorage, "getItem").mockImplementation((key) => {
    if (key === STORAGE_KEYS.THEME) return themeVal;
    if (key === STORAGE_KEYS.PREF_THEME) return "light";
    return null;
  });
  const { result } = renderHook(useTheme, { wrapper: ThemeProvider });
  act(() => {
    window.dispatchEvent(
      new StorageEvent("storage", { key: STORAGE_KEYS.PREF_THEME, newValue: "dark" }),
    );
  });
  expect(result.current.resolvedTheme).toBe("dark");

  themeVal = "light";
  act(() => {
    result.current.setTheme("light");
  });
  expect(result.current.resolvedTheme).toBe("light");
  act(() => {
    window.dispatchEvent(
      new StorageEvent("storage", { key: STORAGE_KEYS.PREF_THEME, newValue: "dark" }),
    );
  });
  expect(result.current.resolvedTheme).toBe("light");
});

it("keeps sandboxed preview overrides in memory", () => {
  const { result } = renderHook(useTheme, { wrapper: PreviewThemeProvider });
  act(() => result.current.setTheme("dark"));
  act(() => {
    window.dispatchEvent(
      new StorageEvent("storage", { key: STORAGE_KEYS.THEME, newValue: "light" }),
    );
  });
  expect(result.current.theme).toBe("dark");
  expect(localStorage.getItem).not.toHaveBeenCalled();
  expect(localStorage.setItem).not.toHaveBeenCalled();
});

it("ignores OS matchMedia changes when explicit light or dark is stored and degrades cleanly when storage throws", () => {
  const media = Object.assign(new EventTarget(), { matches: false });
  vi.stubGlobal("matchMedia", () => media);
  vi.spyOn(localStorage, "getItem").mockImplementation((key) =>
    key === STORAGE_KEYS.THEME ? "dark" : null,
  );
  const darkHook = renderHook(useTheme, { wrapper: ThemeProvider });
  expect(darkHook.result.current.resolvedTheme).toBe("dark");
  act(() => {
    media.matches = false;
    media.dispatchEvent(new Event("change"));
  });
  expect(darkHook.result.current.resolvedTheme).toBe("dark");
  darkHook.unmount();

  vi.spyOn(localStorage, "getItem").mockImplementation(() => {
    throw new Error("storage unavailable");
  });
  vi.spyOn(localStorage, "setItem").mockImplementation(() => {
    throw new Error("storage unavailable");
  });
  const fallbackHook = renderHook(useTheme, { wrapper: ThemeProvider });
  expect(fallbackHook.result.current.theme).toBe("system");
  act(() => {
    media.matches = true;
    media.dispatchEvent(new Event("change"));
  });
  expect(fallbackHook.result.current.resolvedTheme).toBe("dark");
  act(() => fallbackHook.result.current.setTheme("light"));
  expect(fallbackHook.result.current.resolvedTheme).toBe("light");
  act(() => {
    media.matches = true;
    media.dispatchEvent(new Event("change"));
  });
  expect(fallbackHook.result.current.resolvedTheme).toBe("light");
});
