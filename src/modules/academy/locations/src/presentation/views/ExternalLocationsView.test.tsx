import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { en as locationsEn } from "../../../locales/locations.en";
import { ExternalLocationsView } from "./ExternalLocationsView";

function resolveKey(key: string): string {
  const parts = key.split(".");
  let current: unknown = locationsEn;
  for (const part of parts) {
    if (current && typeof current === "object" && part in current) {
      current = (current as Record<string, unknown>)[part];
    } else {
      return key;
    }
  }
  return typeof current === "string" ? current : key;
}

const viewModel = vi.hoisted(() => ({
  canView: true,
  canCreate: true,
  state: {
    stage: "ready" as "ready" | "loading" | "error",
    locations: [] as Array<Record<string, unknown>>,
    branches: [] as Array<Record<string, unknown>>,
    isCreateOpen: false,
    submitting: false,
    errorMessage: null as string | null,
  },
  reload: vi.fn(),
  createLocation: vi.fn(),
}));

const permissionState = vi.hoisted(() => ({ canOverrideBranchScope: true }));

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({ language: "en", direction: "ltr", t: resolveKey }),
}));
vi.mock("@core/hooks/use-module-locales", () => ({
  useModuleLocales: () => {},
}));
vi.mock("@core/hooks/use-detail-sheet-url-state", () => ({
  useDetailSheetUrlState: () => ({
    selectedId: null,
    isOpen: false,
    open: vi.fn(),
    close: vi.fn(),
    setSelectedId: vi.fn(),
    onOpenChange: vi.fn(),
  }),
}));
vi.mock("@core/hooks/use-permission", () => ({
  usePermission: () => permissionState.canOverrideBranchScope,
}));
vi.mock("@modules/academy/shared", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@modules/academy/shared")>();
  return {
    ...actual,
    AcademyWorkspaceGate: ({ children }: { children: ReactNode }) => <>{children}</>,
  };
});
vi.mock("@core/crud/components/generic-crud-view", () => ({
  GenericCrudView: ({
    viewModel: vm,
    emptyState,
  }: {
    viewModel: { items: Array<Record<string, unknown>> };
    emptyState?: ReactNode;
  }) =>
    vm.items.length === 0 ? (
      <div>{emptyState}</div>
    ) : (
      <div>
        {vm.items.map((item) => (
          <div key={String(item.id)}>
            <span>{String(item.nameEn)}</span>
            {item.address ? <span>{String(item.address)}</span> : null}
          </div>
        ))}
      </div>
    ),
}));
vi.mock("../viewmodels/useExternalLocationsViewModel", () => ({
  useExternalLocationsViewModel: () => ({
    tenantId: "tenant-1",
    canView: viewModel.canView,
    canCreate: viewModel.canCreate,
    state: viewModel.state,
    items: viewModel.state.locations,
    loading: viewModel.state.stage === "loading",
    error: viewModel.state.errorMessage,
    refresh: viewModel.reload,
    refreshItems: viewModel.reload,
    searchValue: "",
    handleSearchChange: vi.fn(),
    selectedItems: [],
    setSelectedItems: vi.fn(),
    pagination: {
      page: 1,
      currentPage: 1,
      pageSize: 10,
      itemsCount: viewModel.state.locations.length,
      pagesCount: 1,
      totalCount: viewModel.state.locations.length,
      totalPages: 1,
      hasNextPage: false,
      hasPreviousPage: false,
      onPageChange: vi.fn(),
      onPageSizeChange: vi.fn(),
    },
    isCreateModalOpen: false,
    setIsCreateModalOpen: vi.fn(),
    isEditModalOpen: false,
    setIsEditModalOpen: vi.fn(),
    viewModalOpen: false,
    setViewModalOpen: vi.fn(),
    editingItem: null,
    viewItem: null,
    openEditModal: vi.fn(),
    closeEditModal: vi.fn(),
    openViewModal: vi.fn(),
    closeViewModal: vi.fn(),
    reload: viewModel.reload,
    openCreateDialog: vi.fn(),
    closeCreateDialog: vi.fn(),
    createLocation: viewModel.createLocation,
  }),
}));

describe("ExternalLocationsView operational data", () => {
  beforeEach(() => {
    viewModel.state.stage = "ready";
    viewModel.state.locations = [];
    viewModel.state.branches = [];
    viewModel.state.isCreateOpen = false;
    viewModel.state.errorMessage = null;
    viewModel.reload.mockReset();
    viewModel.createLocation.mockReset();
    permissionState.canOverrideBranchScope = true;
  });
  afterEach(cleanup);

  it("shows only locations returned by the Academy API", () => {
    viewModel.state.locations = [
      {
        id: "loc-real-1",
        nameEn: "East Ground",
        nameAr: "الملعب الشرقي",
        address: "10 East Street",
        contactName: null,
        contactPhone: null,
        notes: null,
        branchId: null,
        availabilityDisclaimer: "Availability unverified",
        isActive: true,
      },
    ];
    render(<ExternalLocationsView />);
    expect(screen.getAllByText("East Ground").length).toBeGreaterThan(0);
    expect(screen.getAllByText("10 East Street").length).toBeGreaterThan(0);
    expect(screen.queryByText("QA Field Beta")).toBeNull();
    expect(screen.queryByText("Main Sports Hall")).toBeNull();
    expect(screen.queryByText("Cap. 44")).toBeNull();
  });

  it("shows an empty state without fabricated locations", () => {
    render(<ExternalLocationsView />);
    expect(screen.getByText("No external locations found.")).toBeTruthy();
    expect(screen.queryByText("QA Field Beta")).toBeNull();
  });

  it("shows a fetch error with a retry action", () => {
    viewModel.state.stage = "error";
    viewModel.state.errorMessage = "Request failed";
    render(<ExternalLocationsView />);
    expect(screen.getByText("Request failed")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Retry" })).toBeTruthy();
  });

  it("shows field-level feedback instead of silently ignoring an empty create form", () => {
    viewModel.state.isCreateOpen = true;
    render(<ExternalLocationsView />);

    const submit = screen.getByRole("button", { name: "Save Location" });
    fireEvent.submit(submit.closest("form")!);

    expect(screen.getByText("Enter the location name in English.")).toBeTruthy();
    expect(screen.getByText("Enter the location name in Arabic.")).toBeTruthy();
    expect(viewModel.createLocation).not.toHaveBeenCalled();
  });

  it("defaults creation to an authorized branch when tenant-wide scope is unavailable", async () => {
    permissionState.canOverrideBranchScope = false;
    viewModel.state.isCreateOpen = true;
    viewModel.state.branches = [
      { id: "branch-allowed", nameEn: "Allowed Branch", nameAr: "الفرع المسموح" },
    ];
    viewModel.createLocation.mockResolvedValue(true);
    render(<ExternalLocationsView />);

    fireEvent.change(screen.getByLabelText("Name (English) *"), {
      target: { value: "External Pitch" },
    });
    fireEvent.change(screen.getByLabelText("Name (Arabic) *"), {
      target: { value: "ملعب خارجي" },
    });
    const submit = screen.getByRole("button", { name: "Save Location" });
    fireEvent.submit(submit.closest("form")!);

    await waitFor(() =>
      expect(viewModel.createLocation).toHaveBeenCalledWith(
        expect.objectContaining({ branchId: "branch-allowed" }),
      ),
    );
  });
});
