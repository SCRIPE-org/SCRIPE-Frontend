import { describe, it, expect, vi } from "vitest";
import { STORAGE_KEYS } from "@core/config/storage-keys";
import { applySettingsToDOM } from "../dom-applicator";
import { defaultSettings } from "../defaults";
import type { Settings } from "../types";

/**
 * applySettingsToDOM batches its DOM writes into a single requestAnimationFrame
 * (see dom-applicator.ts). Tests must flush that frame before asserting.
 */
function flushRaf(): Promise<void> {
  return new Promise((resolve) => requestAnimationFrame(() => resolve()));
}

describe("applySettingsToDOM", () => {
  it("does not write data-theme when colorThemeCustomized is false", async () => {
    // Simulate a stale attribute from a previous session/render to prove the
    // gate actively strips it rather than merely never adding it.
    document.documentElement.setAttribute("data-theme", "green");

    const settings: Settings = {
      ...defaultSettings,
      colorTheme: "blue",
      colorThemeCustomized: false,
    };

    applySettingsToDOM(settings);
    await flushRaf();

    expect(document.documentElement.hasAttribute("data-theme")).toBe(false);
  });

  it("writes data-theme to the current colorTheme when colorThemeCustomized is true", async () => {
    document.documentElement.removeAttribute("data-theme");

    const settings: Settings = {
      ...defaultSettings,
      colorTheme: "violet",
      colorThemeCustomized: true,
    };

    applySettingsToDOM(settings);
    await flushRaf();

    expect(document.documentElement.getAttribute("data-theme")).toBe("violet");
  });

  it("strips legacy cosmetic attrs and inline --bg-override under adaptive shell while keeping spacing/radius/a11y", async () => {
    const root = document.documentElement;
    root.setAttribute("data-shell", "adaptive");
    root.setAttribute("data-theme", "blue");
    root.setAttribute("data-light-bg-theme", "warm");
    root.setAttribute("data-bg-mode", "gradient");
    root.style.setProperty("--bg-override", "linear-gradient(135deg, #3b82f6, #8b5cf6)");

    try {
      applySettingsToDOM({
        ...defaultSettings,
        colorTheme: "blue",
        colorThemeCustomized: true,
        backgroundMode: "gradient",
        highContrast: true,
        reducedMotion: true,
      });
      await flushRaf();

      expect(root.hasAttribute("data-theme")).toBe(false);
      expect(root.hasAttribute("data-light-bg-theme")).toBe(false);
      expect(root.hasAttribute("data-dark-bg-theme")).toBe(false);
      expect(root.hasAttribute("data-secondary-theme")).toBe(false);
      expect(root.hasAttribute("data-bg-mode")).toBe(false);
      expect(root.style.getPropertyValue("--bg-override")).toBe("");
      expect(root.getAttribute("data-spacing")).toBe(defaultSettings.spacingSize);
      expect(root.getAttribute("data-radius")).toBe(defaultSettings.borderRadius);
      expect(root.getAttribute("data-high-contrast")).toBe("true");
      expect(root.getAttribute("data-reduced-motion")).toBe("true");
      for (const retiredAttr of [
        "data-button-style",
        "data-navigation-style",
        "data-icon-style",
        "data-input-style",
        "data-badge-style",
        "data-avatar-style",
      ]) {
        expect(root.hasAttribute(retiredAttr)).toBe(false);
      }
    } finally {
      root.removeAttribute("data-shell");
      root.removeAttribute("data-high-contrast");
      root.removeAttribute("data-reduced-motion");
    }
  });

  it("preserves data-reduced-motion='true' during hydration when PREF_REDUCED_MOTION mirror is 'true'", async () => {
    const root = document.documentElement;
    root.removeAttribute("data-reduced-motion");
    const getItemSpy = vi
      .spyOn(window.localStorage, "getItem")
      .mockImplementation((key) => (key === STORAGE_KEYS.PREF_REDUCED_MOTION ? "true" : null));

    try {
      applySettingsToDOM({
        ...defaultSettings,
        reducedMotion: false,
      });
      await flushRaf();

      expect(getItemSpy).toHaveBeenCalledWith(STORAGE_KEYS.PREF_REDUCED_MOTION);
      expect(root.getAttribute("data-reduced-motion")).toBe("true");
    } finally {
      getItemSpy.mockRestore();
      root.removeAttribute("data-reduced-motion");
    }
  });

  it("writes data-reduced-motion='false' when both settings.reducedMotion and PREF_REDUCED_MOTION mirror are inactive", async () => {
    const root = document.documentElement;
    root.setAttribute("data-reduced-motion", "true");
    const getItemSpy = vi.spyOn(window.localStorage, "getItem").mockReturnValue(null);

    try {
      applySettingsToDOM({
        ...defaultSettings,
        reducedMotion: false,
      });
      await flushRaf();

      expect(root.getAttribute("data-reduced-motion")).toBe("false");
    } finally {
      getItemSpy.mockRestore();
      root.removeAttribute("data-reduced-motion");
    }
  });

  it("falls back to settings.reducedMotion when localStorage access throws", async () => {
    const root = document.documentElement;
    const getItemSpy = vi.spyOn(window.localStorage, "getItem").mockImplementation(() => {
      throw new DOMException("Access denied", "SecurityError");
    });

    try {
      applySettingsToDOM({
        ...defaultSettings,
        reducedMotion: false,
      });
      await flushRaf();

      expect(getItemSpy).toHaveBeenCalledWith(STORAGE_KEYS.PREF_REDUCED_MOTION);
      expect(root.getAttribute("data-reduced-motion")).toBe("false");
    } finally {
      getItemSpy.mockRestore();
      root.removeAttribute("data-reduced-motion");
    }
  });

  it("mirrors PREF_HIGH_CONTRAST ('true'/'false') and PREF_FONT_SIZE without stale SettingsProvider clobber", async () => {
    const root = document.documentElement;
    const store = new Map<string, string>([
      [STORAGE_KEYS.PREF_HIGH_CONTRAST, "true"],
      [STORAGE_KEYS.PREF_FONT_SIZE, "large"],
    ]);
    const getItemSpy = vi
      .spyOn(window.localStorage, "getItem")
      .mockImplementation((key) => store.get(key) ?? null);

    try {
      applySettingsToDOM({
        ...defaultSettings,
        highContrast: false,
        fontSize: "medium",
      });
      await flushRaf();

      expect(root.getAttribute("data-high-contrast")).toBe("true");
      expect(root.style.getPropertyValue("--font-size-base")).toBe("20px");

      // Explicit "false" removes data-high-contrast even if legacy settings.highContrast is true
      store.set(STORAGE_KEYS.PREF_HIGH_CONTRAST, "false");
      store.set(STORAGE_KEYS.PREF_FONT_SIZE, "small");
      applySettingsToDOM({
        ...defaultSettings,
        highContrast: true,
        fontSize: "xl",
      });
      await flushRaf();

      expect(root.hasAttribute("data-high-contrast")).toBe(false);
      expect(root.style.getPropertyValue("--font-size-base")).toBe("14px");
    } finally {
      getItemSpy.mockRestore();
      root.removeAttribute("data-high-contrast");
      root.style.removeProperty("--font-size-base");
    }
  });

  it("never writes retired data-card-style and actively strips stale copies from documentElement", async () => {
    const root = document.documentElement;
    root.setAttribute("data-card-style", "glass");

    try {
      applySettingsToDOM({
        ...defaultSettings,
        cardStyle: "elevated",
      });
      await flushRaf();

      expect(root.hasAttribute("data-card-style")).toBe(false);
    } finally {
      root.removeAttribute("data-card-style");
    }
  });
});
