import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { useOverviewViewModel } from "./useOverviewViewModel";

const mocks = vi.hoisted(() => ({
  tenant: "first",
  getSummary: vi.fn().mockResolvedValue({ totalCustomerAccounts: 2 }),
  getRecentChanges: vi.fn().mockResolvedValue([]),
  getLoginActivity: vi.fn().mockResolvedValue([]),
}));

vi.mock("@modules/monitoring/di", () => ({
  monitoringContainer: { dashboardRepository: mocks },
}));
vi.mock("@core/providers/tenant-context-provider", () => ({
  useCurrentTenantId: () => mocks.tenant,
}));
vi.mock("@core/providers/i18n-provider", () => ({ useI18n: () => ({ t: (key: string) => key }) }));
vi.mock("@core/store/useAppStore", () => ({ useAppStore: () => null }));

it("defers dashboard reads until permitted and separates tenant results", async () => {
  const client = new QueryClient();
  const { result, rerender, unmount } = renderHook(
    (enabled: boolean) => useOverviewViewModel(enabled),
    {
      initialProps: false,
      wrapper: ({ children }: { children: ReactNode }) => (
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      ),
    },
  );
  expect(mocks.getSummary).not.toHaveBeenCalled();
  expect(mocks.getRecentChanges).not.toHaveBeenCalled();
  expect(mocks.getLoginActivity).not.toHaveBeenCalled();
  rerender(true);
  await waitFor(() => expect(result.current.summary.data?.totalCustomerAccounts).toBe(2));
  expect(mocks.getRecentChanges).toHaveBeenCalledWith(5);
  expect(mocks.getLoginActivity).toHaveBeenCalledWith(14);

  mocks.tenant = "second";
  mocks.getSummary.mockResolvedValue({ totalCustomerAccounts: 5 });
  rerender(true);
  await waitFor(() => expect(result.current.summary.data?.totalCustomerAccounts).toBe(5));
  expect(client.getQueryData(["overview", "summary", "first"])).toEqual({ totalCustomerAccounts: 2 });
  unmount();
  client.clear();
});
