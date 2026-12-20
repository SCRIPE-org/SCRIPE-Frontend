import React from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  applyReducedMotionDom,
  hydrateErgonomicsFromPreferences,
  normalizeFontSizeScale,
  normalizeUiDensity,
} from "../utils/preferences-ergonomics.utils";
import { useWorkstationPreferencesViewModel } from "../viewmodels/useWorkstationPreferencesViewModel";
import type { SovereignPreferencesSlice } from "../../domain/entities/SovereignAccountWorkstationEntities";

const mockUpdatePreferences = vi.fn(async (patch: Partial<SovereignPreferencesSlice>) => ({
  themeMode: "dark" as const,
  density: "comfortable" as const,
  defaultLandingRoute: "/overview",
  sidebarCollapsedByDefault: false,
  reducedMotionEnabled: Boolean(patch.reducedMotionEnabled),
  highContrastEnabled: Boolean(patch.highContrastEnabled),
  fontSizeScale: patch.fontSizeScale ?? "medium",
  languageCode: "en" as const,
  operatingTimezone: "UTC",
  firstDayOfWeek: "monday",
  customHotkeysJson: "{}",
  savedFilterPresetsJson: "[]",
  rowVersion: "rv-2",
  ...patch,
}));

vi.mock("@core/providers/theme-provider", () => ({
  useTheme: () => ({
    theme: "dark",
    setTheme: vi.fn(),
    resolvedTheme: "dark",
  }),
}));

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    language: "en",
    setLanguage: vi.fn(),
    direction: "ltr",
    t: (key: string) => key,
  }),
}));

vi.mock("@core/store/useAppStore", () => {
  const state = {
    density: "comfortable" as const,
    setDensity: vi.fn(),
  };
  const useAppStore = (selector: (s: typeof state) => unknown) => selector(state);
  useAppStore.getState = () => state;
  return { useAppStore };
});

vi.mock("@core/ui/sileo-toast", () => ({
  toast: {
    success: vi.fn(),
    warning: vi.fn(),
    error: vi.fn(),
  },
}));

vi.mock("../viewmodels/useSovereignAccountSlicesViewModel", () => ({
  sovereignAccountKeys: {
    preferences: () => ["sovereign-account", "preferences"],
  },
  useAccountPreferencesSliceViewModel: () => ({
    preferences: undefined,
    isLoadingPreferences: false,
    isPreferencesError: false,
    preferencesError: null,
    refetchPreferences: vi.fn(),
    updatePreferences: mockUpdatePreferences,
    isUpdatingPreferences: false,
  }),
}));

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  };
}

describe("data-reduced-motion DOM & ViewModel contract", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    document.documentElement.removeAttribute("data-reduced-motion");
  });

  afterEach(() => {
    document.documentElement.removeAttribute("data-reduced-motion");
  });

  it("writes explicit 'true' value and pre-paint storage mirror when enabled and clears both when disabled", () => {
    applyReducedMotionDom(true);
    expect(document.documentElement.getAttribute("data-reduced-motion")).toBe("true");
    expect(document.documentElement.matches('[data-reduced-motion="true"]')).toBe(true);
    expect(window.localStorage.setItem).toHaveBeenCalledWith("scr_pref_reduced_motion", "true");

    applyReducedMotionDom(false);
    expect(document.documentElement.hasAttribute("data-reduced-motion")).toBe(false);
    expect(document.documentElement.getAttribute("data-reduced-motion")).toBeNull();
    expect(window.localStorage.removeItem).toHaveBeenCalledWith("scr_pref_reduced_motion");
  });

  it("normalizes canonical 3-step densities and maps legacy spacious to comfortable", () => {
    expect(normalizeUiDensity("compact")).toBe("compact");
    expect(normalizeUiDensity("default")).toBe("default");
    expect(normalizeUiDensity("comfortable")).toBe("comfortable");
    expect(normalizeUiDensity("spacious")).toBe("comfortable");
    expect(normalizeUiDensity("invalid")).toBeNull();
  });

  it("hydrates reducedMotionEnabled, highContrastEnabled, and fontSizeScale round-trip cleanly via hydrateErgonomicsFromPreferences", () => {
    const setReducedMotionState = vi.fn();
    const setHighContrastState = vi.fn();
    const setFontSizeScaleState = vi.fn();
    const baseSetters = {
      setDensityState: vi.fn(),
      setAppStoreDensity: vi.fn(),
      setTimezoneState: vi.fn(),
      setHighContrastState,
      setFontSizeScaleState,
      setReducedMotionState,
    };

    hydrateErgonomicsFromPreferences(
      {
        reducedMotionEnabled: true,
        highContrastEnabled: true,
        fontSizeScale: "large",
      } as SovereignPreferencesSlice,
      baseSetters,
    );
    expect(setReducedMotionState).toHaveBeenLastCalledWith(true);
    expect(setHighContrastState).toHaveBeenLastCalledWith(true);
    expect(setFontSizeScaleState).toHaveBeenLastCalledWith("large");
    expect(document.documentElement.getAttribute("data-reduced-motion")).toBe("true");
    expect(document.documentElement.getAttribute("data-high-contrast")).toBe("true");
    expect(document.documentElement.style.getPropertyValue("--font-size-base")).toBe("20px");

    hydrateErgonomicsFromPreferences(
      {
        reducedMotionEnabled: false,
        highContrastEnabled: false,
        fontSizeScale: "medium",
      } as SovereignPreferencesSlice,
      baseSetters,
    );
    expect(setReducedMotionState).toHaveBeenLastCalledWith(false);
    expect(setHighContrastState).toHaveBeenLastCalledWith(false);
    expect(setFontSizeScaleState).toHaveBeenLastCalledWith("medium");
    expect(document.documentElement.hasAttribute("data-reduced-motion")).toBe(false);
    expect(document.documentElement.hasAttribute("data-high-contrast")).toBe(false);
    expect(document.documentElement.style.getPropertyValue("--font-size-base")).toBe("16px");
    expect(normalizeFontSizeScale("LARGE")).toBe("large");
    expect(normalizeFontSizeScale("invalid")).toBeNull();
  });

  it("resets display/motion/density/startup defaults via PUT while preserving locale/timezone and blocking impersonation", async () => {
    const { result } = renderHook(() => useWorkstationPreferencesViewModel(), {
      wrapper: createWrapper(),
    });

    window.sessionStorage.setItem("scr_impersonating", "true");
    try {
      let blocked = true;
      await act(async () => {
        blocked = await result.current.resetPreferencesToDefaults();
      });
      expect(blocked).toBe(false);
      expect(mockUpdatePreferences).not.toHaveBeenCalled();
    } finally {
      window.sessionStorage.removeItem("scr_impersonating");
    }

    let ok = false;
    await act(async () => {
      ok = await result.current.resetPreferencesToDefaults();
    });
    expect(ok).toBe(true);
    const payload = mockUpdatePreferences.mock.calls[0]?.[0];
    expect(payload).toMatchObject({
      themeMode: "system",
      density: "comfortable",
      reducedMotionEnabled: false,
      highContrastEnabled: false,
      fontSizeScale: "medium",
      typographyScale: 100,
      clearStartupTarget: true,
      startupTarget: null,
    });
    expect(payload).not.toHaveProperty("languageCode");
    expect(payload).not.toHaveProperty("operatingTimezone");
  });

  it("reads === 'true' in useWorkstationPreferencesViewModel without false positives from data-reduced-motion='false'", async () => {
    // dom-applicator writes "false" when disabled; hasAttribute() previously returned true!
    document.documentElement.setAttribute("data-reduced-motion", "false");
    const { result: disabledHook, unmount: unmountDisabled } = renderHook(
      () => useWorkstationPreferencesViewModel(),
      { wrapper: createWrapper() },
    );
    expect(disabledHook.current.reducedMotion).toBe(false);
    unmountDisabled();

    // Absent attribute also initializes false
    document.documentElement.removeAttribute("data-reduced-motion");
    const { result: absentHook, unmount: unmountAbsent } = renderHook(
      () => useWorkstationPreferencesViewModel(),
      { wrapper: createWrapper() },
    );
    expect(absentHook.current.reducedMotion).toBe(false);
    unmountAbsent();

    // Explicit "true" initializes true and toggles cleanly round-trip
    document.documentElement.setAttribute("data-reduced-motion", "true");
    const { result: enabledHook } = renderHook(() => useWorkstationPreferencesViewModel(), {
      wrapper: createWrapper(),
    });
    expect(enabledHook.current.reducedMotion).toBe(true);

    await act(async () => {
      enabledHook.current.setReducedMotion(false);
    });
    expect(enabledHook.current.reducedMotion).toBe(false);
    expect(document.documentElement.hasAttribute("data-reduced-motion")).toBe(false);

    await act(async () => {
      enabledHook.current.setReducedMotion(true);
    });
    expect(enabledHook.current.reducedMotion).toBe(true);
    expect(document.documentElement.getAttribute("data-reduced-motion")).toBe("true");
  });
});
