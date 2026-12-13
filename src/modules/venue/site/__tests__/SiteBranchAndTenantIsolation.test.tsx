import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor, renderHook } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useAppStore } from "@core/store/useAppStore";

let mockCurrentTenantId: string | null = "enc-tenant-a";

const repoMocks = vi.hoisted(() => ({
  getAll: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  listBranches: vi.fn(),
}));

const toastMocks = vi.hoisted(() => ({
  success: vi.fn(),
  error: vi.fn(),
  info: vi.fn(),
}));

vi.mock("@core/providers/tenant-context-provider", () => ({
  useCurrentTenantId: () => mockCurrentTenantId,
  useOptionalTenantContext: () =>
    mockCurrentTenantId ? { currentTenant: { id: mockCurrentTenantId, name: "T" } } : null,
}));

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    t: (key: string) => key,
    language: "en" as const,
    direction: "ltr" as const,
    isRtl: false,
  }),
}));

vi.mock("@core/hooks/use-enhanced-toast", () => ({
  useEnhancedToast: () => toastMocks,
}));

vi.mock("@core/ui/select", () => ({
  Select: ({
    value,
    onValueChange,
    disabled,
    children,
  }: {
    value: string;
    onValueChange: (val: string) => void;
    disabled?: boolean;
    children: React.ReactNode;
  }) => (
    <select
      aria-label="branch-select"
      data-testid="branch-select"
      value={value}
      disabled={disabled}
      onChange={(e) => onValueChange(e.target.value)}
    >
      {children}
    </select>
  ),
  SelectTrigger: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  SelectValue: () => null,
  SelectContent: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  SelectItem: ({ value, children }: { value: string; children: React.ReactNode }) => (
    <option value={value}>{children}</option>
  ),
}));

vi.mock("../src/presentation/components/SiteLocationFields", () => ({
  SiteLocationFields: () => <div data-testid="site-location-fields" />,
}));

vi.mock("@modules/venue/di", () => ({
  venueContainer: {
    siteRepository: repoMocks,
  },
}));

vi.mock("@modules/venue/shared/src/presentation/viewmodels/useVenueServiceLocator", () => ({
  useVenueServiceLocatorStatic: {
    siteRepository: repoMocks,
  },
}));

import { SiteFormDialog } from "../src/presentation/components/SiteFormDialog";
import { useSiteFormViewModel } from "../src/presentation/viewmodels/useSiteFormViewModel";
import { Site } from "../src/domain/entities/Site";
import { sovereignAccountKeys } from "@modules/profile/core/src/presentation/utils/sovereignAccountKeys";

describe("SiteFormDialog branchId parity & OSEC-15 query isolation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockCurrentTenantId = "enc-tenant-a";
    useAppStore.setState({
      isAuthenticated: true,
      _hasHydrated: true,
      permissions: ["branches.view", "sites.create", "sites.update"],
      roles: [],
      user: { id: "user-1", username: "branch.mgr", tenantId: "enc-tenant-a" } as never,
    });
    repoMocks.getAll.mockResolvedValue({ items: [], totalCount: 0, totalPages: 0 });
    repoMocks.listBranches.mockResolvedValue([
      { id: "enc-branch-1", name: "Maadi Branch", code: "BR-MAADI" },
      { id: "enc-branch-2", name: "Zayed Branch", code: "BR-ZAYED" },
    ]);
    repoMocks.create.mockResolvedValue("enc-site-new");
    repoMocks.update.mockResolvedValue(undefined);
  });

  it("includes selected branchId when creating a new Site", async () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={qc}>
        <SiteFormDialog open={true} onOpenChange={vi.fn()} />
      </QueryClientProvider>,
    );

    await waitFor(() => {
      expect(repoMocks.listBranches).toHaveBeenCalled();
      expect(screen.getByTestId("branch-select")).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText(/site\.fields\.name/i), {
      target: { value: "Maadi Courts" },
    });
    fireEvent.change(screen.getByTestId("branch-select"), {
      target: { value: "enc-branch-1" },
    });

    fireEvent.submit(screen.getByLabelText(/site\.fields\.name/i).closest("form")!);

    await waitFor(() => {
      expect(repoMocks.create).toHaveBeenCalledWith({
        name: "Maadi Courts",
        branchId: "enc-branch-1",
        address: undefined,
        timeZone: "Asia/Riyadh",
      });
    });
  });

  it("pre-populates existing site.branchId and sends updated branchId on edit", async () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const existing = new Site({
      id: "enc-site-1",
      name: "Old Site",
      branchId: "enc-branch-1",
      address: "10 Nile St",
      timeZone: "Africa/Cairo",
    });

    render(
      <QueryClientProvider client={qc}>
        <SiteFormDialog open={true} onOpenChange={vi.fn()} site={existing} />
      </QueryClientProvider>,
    );

    await waitFor(() => {
      expect((screen.getByTestId("branch-select") as HTMLSelectElement).value).toBe("enc-branch-1");
    });

    fireEvent.change(screen.getByTestId("branch-select"), {
      target: { value: "enc-branch-2" },
    });
    fireEvent.submit(screen.getByLabelText(/site\.fields\.name/i).closest("form")!);

    await waitFor(() => {
      expect(repoMocks.update).toHaveBeenCalledWith("enc-site-1", {
        name: "Old Site",
        branchId: "enc-branch-2",
        address: "10 Nile St",
        timeZone: "Africa/Cairo",
      });
    });
  });

  it("isolates useSiteFormViewModel query keys per active tenant context (OSEC-15)", async () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={qc}>{children}</QueryClientProvider>
    );

    const { rerender } = renderHook(() => useSiteFormViewModel(true), { wrapper });

    await waitFor(() => {
      expect(repoMocks.getAll).toHaveBeenCalledTimes(1);
    });

    mockCurrentTenantId = "enc-tenant-b";
    rerender();

    await waitFor(() => {
      expect(repoMocks.getAll).toHaveBeenCalledTimes(2);
    });

    const keys = qc
      .getQueryCache()
      .getAll()
      .map((q) => q.queryKey);
    expect(keys).toContainEqual(["sites", "list", "enc-tenant-a"]);
    expect(keys).toContainEqual(["sites", "list", "enc-tenant-b"]);
    expect(keys).toContainEqual(["sites", "branches", "enc-tenant-a"]);
    expect(keys).toContainEqual(["sites", "branches", "enc-tenant-b"]);

    expect(sovereignAccountKeys.context("enc-tenant-a")).not.toEqual(
      sovereignAccountKeys.context("enc-tenant-b"),
    );
    expect(sovereignAccountKeys.context()).toEqual(["sovereign-account", "context"]);
  });
});
