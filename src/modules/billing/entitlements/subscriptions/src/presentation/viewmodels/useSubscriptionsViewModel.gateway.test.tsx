import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { useSubscriptionsViewModel } from "./useSubscriptionsViewModel";

const api = vi.hoisted(() => ({
  createBillingPortal: vi.fn(),
  createCheckoutSession: vi.fn(),
  cancelGatewaySubscription: vi.fn(),
  success: vi.fn(),
  error: vi.fn(),
  sync: vi.fn(),
}));
vi.mock("@modules/entitlements/di", () => ({
  entitlementsContainer: {
    billingRepository: api,
    subscriptionRepository: {
      getByTenant: async () => [
        { status: "PendingPayment", editionId: "starter", type: "Monthly", currency: "EGP" },
      ],
    },
    editionRepository: { getPromotions: async () => [] },
  },
}));
vi.mock("@core/services/module-bridges", () => ({
  getTenantRepository: async () => ({
    getById: async () => ({ adminEmail: "admin@example.test" }),
  }),
}));
vi.mock("@core/hooks/use-enhanced-toast", () => ({ useEnhancedToast: () => api }));
vi.mock("@core/hooks/use-session-authorization-sync", () => ({
  useSessionAuthorizationSync: () => api.sync,
}));
vi.mock("@core/providers/i18n-provider", () => ({ useI18n: () => ({ t: (key: string) => key }) }));

function setup() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  const hook = renderHook(() => useSubscriptionsViewModel("tenant-a"), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    ),
  });
  return { ...hook, client };
}

describe("tenant subscription gateway", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("does not open the previous tenant's portal after leaving the subscription view", async () => {
    const open = vi.spyOn(window, "open").mockReturnValue(null);
    let finish!: (value: { url: string }) => void;
    api.createBillingPortal.mockReturnValueOnce(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    const { result, unmount, client } = setup();
    act(() => result.current.openBillingPortal());
    await waitFor(() =>
      expect(api.createBillingPortal).toHaveBeenCalledWith("tenant-a", window.location.href),
    );
    unmount();
    finish({ url: "https://billing.example.test/portal" });
    await waitFor(() => expect(client.isMutating()).toBe(0));
    expect(open).not.toHaveBeenCalled();
    expect(api.success).not.toHaveBeenCalled();
  });

  it("opens the current tenant's valid portal with an isolated opener", async () => {
    const open = vi.spyOn(window, "open").mockReturnValue(null);
    api.createBillingPortal.mockResolvedValueOnce({ url: "https://billing.example.test/portal" });
    const { result } = setup();
    act(() => result.current.openBillingPortal());
    await waitFor(() =>
      expect(open).toHaveBeenCalledWith(
        "https://billing.example.test/portal",
        "_blank",
        "noopener,noreferrer",
      ),
    );
  });

  it("retains the selected gateway, admin email and pending subscription terms", async () => {
    api.createCheckoutSession.mockResolvedValueOnce({
      url: "https://billing.example.test/link",
      qrCodeBase64: "qr",
      emailSent: true,
    });
    const { result } = setup();
    await waitFor(() => expect(result.current.tenantAdminEmail).toBe("admin@example.test"));
    await waitFor(() => expect(result.current.hasPendingPaymentSubscription).toBe(true));
    act(() => result.current.openGatewaySelection("send"));
    act(() => result.current.handleGatewaySelected("selected"));
    await waitFor(() => expect(result.current.showCheckoutDialog).toBe(true));
    expect(api.createCheckoutSession).toHaveBeenCalledWith(
      "tenant-a",
      expect.objectContaining({
        editionId: "starter",
        currency: "EGP",
        subscriptionType: "Monthly",
        gatewayOverride: "selected",
        sendToEmail: "admin@example.test",
        generateQrCode: true,
      }),
    );
    expect(result.current.checkoutQrCode).toBe("qr");
    expect(result.current.checkoutEmailSent).toBe(true);
  });
});
