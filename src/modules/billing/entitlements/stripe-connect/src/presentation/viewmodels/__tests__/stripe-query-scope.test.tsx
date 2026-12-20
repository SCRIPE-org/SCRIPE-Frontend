import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { expect, it, vi } from "vitest";
import { usePayoutsViewModel } from "../usePayoutsViewModel";
import { usePlatformStripeViewModel } from "../../../../../platform-stripe/src/presentation/viewmodels/usePlatformStripeViewModel";

const mock = vi.hoisted(() => ({
  tenant: "t1",
  actor: "a",
  ready: false,
  getTenantStatus: vi.fn(),
  getTenantCommissions: vi.fn(),
  getDashboard: vi.fn(),
}));
vi.mock("@core/cache/use-module-query-scope", () => ({
  useModuleQueryScope: () => ({
    tenantScope: mock.ready ? mock.tenant + "|" + mock.actor : "__unresolved__",
    tenantSegment: mock.tenant,
    isScopeReady: mock.ready,
  }),
}));
vi.mock("@modules/entitlements/di", () => ({
  entitlementsContainer: { connectRepository: mock, platformStripeRepository: mock },
}));
vi.mock("@core/hooks/use-enhanced-toast", () => ({ useEnhancedToast: () => ({}) }));
vi.mock("@core/providers/i18n-provider", () => ({ useI18n: () => ({}) }));

it("blocks unresolved Stripe reads and isolates even fresh results across actors and tenants", async () => {
  const client = new QueryClient();
  mock.getDashboard.mockImplementation(async () => ({ actor: mock.actor }));
  mock.getTenantStatus.mockImplementation(async () => ({ tenantId: mock.tenant }));
  mock.getTenantCommissions.mockImplementation(async () => ({
    items: [],
    totalCount: mock.actor === "a" ? 1 : 2,
  }));
  const { result, rerender, unmount } = renderHook(
    () => ({ payouts: usePayoutsViewModel(), stripe: usePlatformStripeViewModel() }),
    {
      wrapper: ({ children }) => (
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      ),
    },
  );
  expect(mock.getDashboard).not.toHaveBeenCalled();
  expect(mock.getTenantStatus).not.toHaveBeenCalled();
  mock.ready = true;
  rerender();
  await waitFor(() => expect(result.current.payouts.totalCount).toBe(1));
  mock.actor = "b";
  rerender();
  expect(result.current.stripe.dashboard).toBeUndefined();
  expect(result.current.payouts.account).toBeNull();
  await waitFor(() => expect(result.current.payouts.totalCount).toBe(2));
  mock.tenant = "t2";
  rerender();
  expect(result.current.payouts.account).toBeNull();
  await waitFor(() =>
    expect(mock.getTenantCommissions).toHaveBeenCalledWith("t2", expect.anything()),
  );
  expect(mock.getDashboard).toHaveBeenCalledTimes(3);
  expect(mock.getTenantStatus).toHaveBeenCalledTimes(3);
  unmount();
  client.clear();
});
