import { describe, it, expect } from "vitest";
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
    } finally {
      root.removeAttribute("data-shell");
      root.removeAttribute("data-high-contrast");
      root.removeAttribute("data-reduced-motion");
    }
  });
});
