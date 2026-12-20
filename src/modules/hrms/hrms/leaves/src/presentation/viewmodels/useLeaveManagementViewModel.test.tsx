import { it, expect, vi, beforeEach, describe } from "vitest";
import { renderHook, act, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import type { LeaveRequest } from "../../domain/entities/LeaveRequest";
import { useLeaveManagementViewModel } from "./useLeaveManagementViewModel";

const ctx = vi.hoisted(() => ({
  user: "alice",
  tenant: "one",
  allow: new Set<string>(),
  success: vi.fn(),
  error: vi.fn(),
}));
const repo = vi.hoisted(() => ({
  getLeaveBalances: vi.fn(async () => ({ items: [] })),
  getLeaveRequests: vi.fn(async () => ({ items: [] })),
  getLeaveTypes: vi.fn(async () => []),
  getPublicHolidays: vi.fn(async () => []),
  getSummaryReport: vi.fn(async () => ({ items: [] })),
  getUpcomingApprovedLeaves: vi.fn(async () => []),
  approveLeaveRequest: vi.fn(async () => {}),
  rejectLeaveRequest: vi.fn(async () => {}),
  cancelLeaveRequest: vi.fn(async () => {}),
}));
vi.mock("../../../../di", () => ({ hrmsContainer: { leaveRepository: repo } }));
vi.mock("@core/providers/tenant-context-provider", () => ({
  useCurrentTenantId: () => ctx.tenant,
}));
vi.mock("@core/store/useAppStore", () => ({
  useAppStore: (pick: (s: unknown) => unknown) =>
    pick({ user: { id: ctx.user, tenantId: ctx.tenant } }),
}));
vi.mock("@core/providers/i18n-provider", () => ({ useI18n: () => ({ t: (key: string) => key }) }));
vi.mock("@core/hooks/use-enhanced-toast", () => ({
  useEnhancedToast: () => ({ success: ctx.success, error: ctx.error }),
}));
vi.mock("@core/hooks/use-permission", () => ({
  usePermission: (key: string) => ctx.allow.has(key),
}));
function setup() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity } },
  });
  return {
    client,
    ...renderHook(() => useLeaveManagementViewModel(), {
      wrapper: ({ children }: { children: ReactNode }) => (
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      ),
    }),
  };
}
const request = { id: "r1", canApprove: true, canReject: true, canCancel: true } as LeaveRequest;
describe("leave management", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    ctx.tenant = "one";
    ctx.user = "alice";
    ctx.allow = new Set(["leave-requests.view"]);
  });
  it("loads only requests for a requests-only account", async () => {
    const { result } = setup();
    await waitFor(() => expect(repo.getLeaveRequests).toHaveBeenCalledTimes(1));
    expect(result.current.activeTab).toBe("requests");
    expect(repo.getLeaveBalances).not.toHaveBeenCalled();
    expect(repo.getPublicHolidays).not.toHaveBeenCalled();
    expect(repo.getLeaveTypes).not.toHaveBeenCalled();
  });
  it("avoids inactive tab reads and resets paging after changing a filter", () => {
    ctx.allow.add("leave-balances.view");
    const { result } = setup();
    expect(repo.getLeaveRequests).not.toHaveBeenCalled();
    act(() => result.current.setPage(3));
    act(() => result.current.setSearchTerm("name"));
    expect(result.current.page).toBe(1);
    act(() => {
      result.current.setActiveTab("requests");
      result.current.setRequestPage(5);
    });
    act(() => result.current.setRequestStatusFilter("Approved"));
    expect(result.current.requestPage).toBe(1);
  });
  it("partitions cached requests by user even in the same tenant", async () => {
    const { rerender, client } = setup();
    await waitFor(() => expect(client.isFetching()).toBe(0));
    ctx.user = "bob";
    rerender();
    await waitFor(() => expect(repo.getLeaveRequests).toHaveBeenCalledTimes(2));
  });
  it("rejects a stale approval callback after unmount", async () => {
    ctx.allow.add("leave-requests.approve");
    const { result, unmount } = setup();
    act(() => result.current.openDecisionModal(request, "approve"));
    const approve = result.current.executeDecision;
    unmount();
    await act(async () => approve("ok"));
    expect(repo.approveLeaveRequest).not.toHaveBeenCalled();
  });
  it("does not open a decision for a missing permission or ineligible row", () => {
    const { result } = setup();
    act(() => result.current.openDecisionModal(request, "approve"));
    expect(result.current.decisionModalAction).toBeNull();
    ctx.allow.add("leave-requests.approve");
    const other = setup();
    act(() =>
      other.result.current.openDecisionModal(
        { ...request, canApprove: false } as LeaveRequest,
        "approve",
      ),
    );
    expect(other.result.current.decisionModalAction).toBeNull();
  });
  it.each(["approve", "reject", "cancel"] as const)(
    "sends the exact %s payload and refreshes reports",
    async (action) => {
      ctx.allow.add("leave-requests." + action);
      ctx.allow.add("leave-reports.view");
      const { result, client } = setup();
      act(() => result.current.setActiveTab("reports"));
      await waitFor(() => expect(client.isFetching()).toBe(0));
      act(() => result.current.setActiveTab("requests"));
      act(() => result.current.openDecisionModal(request, action));
      act(() => result.current.executeDecision("note"));
      await waitFor(() => expect(ctx.success).toHaveBeenCalledTimes(1));
      expect(
        repo[
          (action + "LeaveRequest") as
            | "approveLeaveRequest"
            | "rejectLeaveRequest"
            | "cancelLeaveRequest"
        ],
      ).toHaveBeenCalledWith(
        "r1",
        action === "approve" ? { decisionReason: "note" } : { reason: "note" },
      );
      expect(result.current.decisionModalAction).toBeNull();
      act(() => result.current.setActiveTab("reports"));
      await waitFor(() => expect(repo.getSummaryReport).toHaveBeenCalledTimes(2));
      if (action !== "reject") expect(repo.getUpcomingApprovedLeaves).toHaveBeenCalledTimes(2);
    },
  );
});
