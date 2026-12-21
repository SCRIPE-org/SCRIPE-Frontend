import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SovereignCommandBar } from "../components/SovereignCommandBar";

const mockPush = vi.fn();

vi.mock("@core/routing/navigation", () => ({
  useRouter: () => ({ push: mockPush }),
  usePathname: () => "/account/dossier",
}));

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({ t: (key: string) => key }),
}));

vi.mock("../viewmodels/useSovereignAccountSlicesViewModel", () => ({
  useAccountContextSliceViewModel: () => ({
    principalContext: { principalKind: "TenantAdmin" },
    featureFlags: { planAndQuotasEnabled: true, integrationsEnabled: true },
  }),
}));

describe("SovereignCommandBar keyboard navigation", () => {
  beforeEach(() => {
    mockPush.mockReset();
  });

  it("exposes combobox label and moves active option via ArrowDown, ArrowUp, Home, End, and Enter", () => {
    const onOpenChange = vi.fn();
    render(<SovereignCommandBar open={true} onOpenChange={onOpenChange} />);

    const input = screen.getByRole("combobox", {
      name: "profile.commandBar.searchPlaceholder",
    });
    const options = screen.getAllByRole("option");
    expect(options.length).toBeGreaterThan(2);
    expect(input.getAttribute("aria-activedescendant")).toBe(options[0].id);

    fireEvent.keyDown(input, { key: "ArrowDown" });
    expect(input.getAttribute("aria-activedescendant")).toBe(options[1].id);
    expect(options[1].getAttribute("aria-selected")).toBe("true");

    fireEvent.keyDown(input, { key: "End" });
    expect(input.getAttribute("aria-activedescendant")).toBe(options[options.length - 1].id);

    fireEvent.keyDown(input, { key: "Home" });
    expect(input.getAttribute("aria-activedescendant")).toBe(options[0].id);

    fireEvent.keyDown(input, { key: "ArrowUp" });
    expect(input.getAttribute("aria-activedescendant")).toBe(options[options.length - 1].id);

    fireEvent.keyDown(input, { key: "Enter" });
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(mockPush).toHaveBeenCalledWith("/account/integrations");
  });
});
