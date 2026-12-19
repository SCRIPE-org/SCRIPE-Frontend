import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { STORAGE_KEYS } from "@core/config/storage-keys";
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
