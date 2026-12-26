import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { STORAGE_KEYS } from "@core/config/storage-keys";
import { PreviewThemeProvider } from "../theme-surface";
import { ThemeProvider, useTheme } from "../theme-provider";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.clearAllMocks();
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
  expect(localStorage.setItem).toHaveBeenCalledWith("theme", "light");
  expect(document.documentElement.style.colorScheme).toBe("light");
  act(() => {
    window.dispatchEvent(new StorageEvent("storage", { key: "theme", newValue: "dark" }));
  });
  expect(document.documentElement.classList.contains("dark")).toBe(true);
  expect(localStorage.setItem).toHaveBeenCalledTimes(1);
  expect(localStorage.setItem).toHaveBeenCalledWith("theme", "light");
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
    if (key === "theme") return themeVal;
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
    window.dispatchEvent(new StorageEvent("storage", { key: "theme", newValue: "light" }));
  });
  expect(result.current.theme).toBe("dark");
  expect(localStorage.getItem).not.toHaveBeenCalled();
  expect(localStorage.setItem).not.toHaveBeenCalled();
});

it("ignores OS matchMedia changes when explicit light or dark is stored and degrades cleanly when storage throws", () => {
  const media = Object.assign(new EventTarget(), { matches: false });
  vi.stubGlobal("matchMedia", () => media);
  vi.spyOn(localStorage, "getItem").mockImplementation((key) => (key === "theme" ? "dark" : null));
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
