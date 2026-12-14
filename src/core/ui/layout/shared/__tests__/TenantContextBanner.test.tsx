import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { TenantContextBanner } from "../tenant-context-banner";

const mockExitTenantWorld = vi.fn();
const mockBridgeStopImpersonation = vi.fn();
let mockBridgeIsImpersonating = false;
let mockAdminIsTenantOverride = false;
let mockActiveTenantName: string | null = null;
let mockCurrentTenant: { name: string } | null = null;

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    t: (key: string) => key,
    language: "en",
    direction: "ltr",
  }),
}));

vi.mock("@core/providers/tenant-context-provider", () => ({
  useTenantContext: () => ({
    currentTenant: mockCurrentTenant,
    exitTenantWorld: mockExitTenantWorld,
  }),
}));

vi.mock("@core/hooks/useAdminContext", () => ({
  useAdminContext: () => ({
    activeTenantId: mockAdminIsTenantOverride ? "tenant-1" : null,
    activeTenantName: mockActiveTenantName,
    isImpersonating: mockAdminIsTenantOverride,
  }),
}));

vi.mock("@core/hooks/use-auth-bridge", () => ({
  useCoreImpersonation: () => ({
    isImpersonating: mockBridgeIsImpersonating,
    stopImpersonation: mockBridgeStopImpersonation,
  }),
}));

describe("TenantContextBanner", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockBridgeIsImpersonating = false;
    mockAdminIsTenantOverride = false;
    mockActiveTenantName = null;
    mockCurrentTenant = null;
  });

  it("renders nothing when neither impersonating nor inside a tenant override", () => {
    const { container } = render(<TenantContextBanner />);
    expect(container.firstChild).toBeNull();
  });

  it("uses @core/hooks/use-auth-bridge by default to stop impersonation", () => {
    mockBridgeIsImpersonating = true;
    render(<TenantContextBanner />);

    const button = screen.getByRole("button", { name: "chrome.tenantBanner.stopImpersonation" });
    fireEvent.click(button);

    expect(mockBridgeStopImpersonation).toHaveBeenCalledTimes(1);
  });

  it("supports dependency-inverted impersonation override prop", () => {
    const customStop = vi.fn();
    render(
      <TenantContextBanner
        impersonation={{ isImpersonating: true, stopImpersonation: customStop }}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "chrome.tenantBanner.stopImpersonation" }));

    expect(customStop).toHaveBeenCalledTimes(1);
    expect(mockBridgeStopImpersonation).not.toHaveBeenCalled();
  });

  it("renders tenant override banner and exits tenant world cleanly", () => {
    mockAdminIsTenantOverride = true;
    mockActiveTenantName = "Al-Ahly SC";
    mockCurrentTenant = { name: "Al-Ahly SC" };
    render(<TenantContextBanner />);

    expect(screen.getByText(/Al-Ahly SC/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "chrome.tenantBanner.exitTenantContext" }));
    expect(mockExitTenantWorld).toHaveBeenCalledTimes(1);
  });
});
