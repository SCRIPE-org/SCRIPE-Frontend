import { afterEach, describe, it, expect, vi, beforeEach } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { SettingsView } from "./SettingsView";

vi.mock("@core/hooks/use-module-locales", () => ({
  useModuleLocales: vi.fn(),
}));

vi.mock("@core/hooks/use-enhanced-toast", () => ({
  useEnhancedToast: () => ({ toast: vi.fn() }),
}));

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    t: (key: string) => key,
    language: "en",
    direction: "ltr",
  }),
}));

vi.mock("@core/providers/settings-provider", () => ({
  useSettings: () => ({
    autoSave: true,
    overrideControl: { allowAdminOverride: false, allowedPaths: [] },
    exportSettings: () => "{}",
    importSettings: () => true,
    resetSettings: vi.fn(),
  }),
}));

vi.mock("./settings/stage", () => ({
  Stage: () => <div data-testid="settings-stage" />,
}));

vi.mock("./settings/settings-nav", () => ({
  SETTINGS_GROUPS: [{ id: "appearance", icon: () => null, labelKey: "appearance" }],
  GROUP_PANELS: {
    appearance: () => <div data-testid="appearance-panel" />,
  },
  GroupNav: () => <nav data-testid="settings-nav" />,
  groupLabel: () => "Appearance",
  rowLabel: () => "Theme",
  matchRows: () => [],
}));

describe("SettingsView keyboard & responsive layout containment", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it("does not hijack global Ctrl+K or Cmd+K and removes misleading kbd hint", () => {
    render(<SettingsView />);

    const searchInput = screen.getByRole("searchbox", { name: "common.search" });
    expect(screen.queryByText("⌘K")).toBeNull();

    const outsideButton = document.createElement("button");
    document.body.appendChild(outsideButton);
    outsideButton.focus();

    const event = new KeyboardEvent("keydown", {
      key: "k",
      code: "KeyK",
      ctrlKey: true,
      bubbles: true,
      cancelable: true,
    });
    const dispatched = window.dispatchEvent(event);

    expect(dispatched).toBe(true);
    expect(event.defaultPrevented).toBe(false);
    expect(document.activeElement).not.toBe(searchInput);

    outsideButton.remove();
  });

  it("keeps Stage sticky only at xl+ and avoids nested <main> landmarks", () => {
    const { container } = render(<SettingsView />);

    const aside = container.querySelector("aside");
    expect(aside).not.toBeNull();
    expect(aside?.className).toContain("xl:sticky");
    expect(aside?.className).not.toMatch(/(?:^|\s)sticky(?:\s|$)/);
    expect(container.querySelector("main")).toBeNull();
  });
});
