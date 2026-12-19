import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { NexusSearchPalette } from "../nexus-search-palette";

vi.mock("@core/routing/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => "/overview",
}));

vi.mock("@core/navigation/search", () => ({
  buildSearchIndex: () => [],
}));

vi.mock("@core/navigation/store/useNavigationStore", () => ({
  useNavigationStore: () => [],
}));

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({ t: (k: string) => k, language: "ar", direction: "rtl" }),
}));

vi.mock("@core/providers/workspace-provider", () => ({
  useWorkspace: () => ({
    workspaces: [],
    activeWorkspace: null,
  }),
}));

vi.mock("@core/navigation/presentation/hooks/useRailStartPageToggle", () => ({
  useRailStartPageToggle: () => ({
    isCurrentStartPage: false,
    canToggleStartPage: false,
    toggleStartPage: vi.fn(),
  }),
}));

describe("NexusSearchPalette Arabic layout Cmd/Ctrl+KeyK shortcut", () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it("toggles palette open when Ctrl+KeyK is pressed on an Arabic keyboard layout", () => {
    const onOpenChange = vi.fn();
    render(<NexusSearchPalette open={false} onOpenChange={onOpenChange} />);

    fireEvent.keyDown(document, {
      ctrlKey: true,
      code: "KeyK",
      key: "ن",
    });

    expect(onOpenChange).toHaveBeenCalledWith(true);
  });
});
