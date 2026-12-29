import React from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { broadcastAccountPreferencesSynced } from "@core/common/personal-preferences-sync";
import {
  applyFontSizeScaleDom,
  applyHighContrastDom,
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

  it("mirrors highContrast ('true'/'false') and fontSizeScale to localStorage and DOM safely", () => {
    applyHighContrastDom(true);
    expect(document.documentElement.getAttribute("data-high-contrast")).toBe("true");
    expect(window.localStorage.setItem).toHaveBeenCalledWith("scr_pref_high_contrast", "true");

    applyHighContrastDom(false);
    expect(document.documentElement.hasAttribute("data-high-contrast")).toBe(false);
    expect(window.localStorage.setItem).toHaveBeenCalledWith("scr_pref_high_contrast", "false");

    applyFontSizeScaleDom("xl");
    expect(document.documentElement.style.getPropertyValue("--font-size-base")).toBe("22px");
    expect(window.localStorage.setItem).toHaveBeenCalledWith("scr_pref_font_size", "xl");

    const setItemSpy = vi.spyOn(window.localStorage, "setItem").mockImplementation(() => {
      throw new DOMException("Access denied", "SecurityError");
    });
    try {
      expect(() => applyHighContrastDom(true)).not.toThrow();
      expect(() => applyFontSizeScaleDom("small")).not.toThrow();
    } finally {
      setItemSpy.mockRestore();
      document.documentElement.removeAttribute("data-high-contrast");
      document.documentElement.style.removeProperty("--font-size-base");
    }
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

  it("resets display/motion/density/startup defaults via PUT, reconciles from server response, and blocks impersonation writes", async () => {
    const { result } = renderHook(() => useWorkstationPreferencesViewModel(), {
      wrapper: createWrapper(),
    });

    window.sessionStorage.setItem("scr_impersonating", "true");
    try {
      let blocked = true;
      await act(async () => {
        blocked = await result.current.resetPreferencesToDefaults();
        result.current.setHighContrast(true);
        result.current.setFontSizeScale("xl");
        result.current.setDensity("compact");
        result.current.setReducedMotion(true);
        result.current.setTheme("light");
        result.current.setLanguage("ar");
        result.current.setTimezone("Africa/Cairo");
      });
      expect(blocked).toBe(false);
      expect(result.current.highContrast).toBe(false);
      expect(result.current.fontSizeScale).toBe("medium");
      expect(result.current.density).toBe("comfortable");
      expect(result.current.reducedMotion).toBe(false);
      expect(document.documentElement.hasAttribute("data-high-contrast")).toBe(false);
      expect(mockUpdatePreferences).not.toHaveBeenCalled();
    } finally {
      window.sessionStorage.removeItem("scr_impersonating");
    }

    mockUpdatePreferences.mockResolvedValueOnce({
      themeMode: "light" as const,
      density: "default" as const,
      defaultLandingRoute: "/overview",
      sidebarCollapsedByDefault: false,
      reducedMotionEnabled: false,
      highContrastEnabled: false,
      fontSizeScale: "small" as const,
      languageCode: "en" as const,
      operatingTimezone: "Africa/Cairo",
      firstDayOfWeek: "monday",
      customHotkeysJson: "{}",
      savedFilterPresetsJson: "[]",
      rowVersion: "rv-3",
    });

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
    // Reconciles state/DOM from the authoritative server response rather than hardcoded defaults
    expect(result.current.density).toBe("default");
    expect(result.current.fontSizeScale).toBe("small");
    expect(result.current.timezone).toBe("Africa/Cairo");
    expect(document.documentElement.style.getPropertyValue("--font-size-base")).toBe("14px");
  });

  it("handles throwing sessionStorage inside isImpersonationSession without crashing", async () => {
    const getItemSpy = vi.spyOn(window.sessionStorage, "getItem").mockImplementation(() => {
      throw new DOMException("Access denied", "SecurityError");
    });
    try {
      const { result } = renderHook(() => useWorkstationPreferencesViewModel(), {
        wrapper: createWrapper(),
      });
      await act(async () => {
        result.current.setHighContrast(true);
      });
      expect(result.current.highContrast).toBe(true);
      expect(mockUpdatePreferences).toHaveBeenCalledTimes(1);
    } finally {
      getItemSpy.mockRestore();
      document.documentElement.removeAttribute("data-high-contrast");
    }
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

  it("protects in-flight account edits from stale external sync-hook snapshots while hydrating unrelated fields", async () => {
    type MockPrefsResult = Awaited<ReturnType<typeof mockUpdatePreferences>>;
    let resolveSave!: (value: MockPrefsResult) => void;
    mockUpdatePreferences.mockImplementationOnce(
      () =>
        new Promise<MockPrefsResult>((resolve) => {
          resolveSave = resolve;
        }),
    );

    const { result } = renderHook(() => useWorkstationPreferencesViewModel(), {
      wrapper: createWrapper(),
    });

    await act(async () => {
      result.current.setHighContrast(true);
    });
    expect(result.current.highContrast).toBe(true);
    expect(result.current.density).toBe("comfortable");

    // Stale runtime GET snapshot arrives while highContrast save is still in-flight
    act(() => {
      broadcastAccountPreferencesSynced({
        source: "sync-hook",
        preferences: {
          highContrastEnabled: false,
          interfaceDensity: "compact",
          rowVersion: "rv-stale",
        },
      });
    });

    // Pending highContrast edit is preserved; unrelated density still hydrates
    expect(result.current.highContrast).toBe(true);
    expect(result.current.density).toBe("compact");

    await act(async () => {
      resolveSave({
        themeMode: "dark",
        density: "comfortable",
        defaultLandingRoute: "/overview",
        sidebarCollapsedByDefault: false,
        reducedMotionEnabled: false,
        highContrastEnabled: true,
        fontSizeScale: "medium",
        languageCode: "en",
        operatingTimezone: "UTC",
        firstDayOfWeek: "monday",
        customHotkeysJson: "{}",
        savedFilterPresetsJson: "[]",
        rowVersion: "rv-final",
      });
      await Promise.resolve();
    });

    expect(result.current.highContrast).toBe(true);
  });
});
