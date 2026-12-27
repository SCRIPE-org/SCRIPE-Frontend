import { render } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { SYSTEM_PERMISSIONS } from "@core/common/types/permissions";
import type { CrudConfig } from "@core/crud/components/generic-crud-view";
import type { UserGroupListItem } from "../../viewmodels/useUserGroupsViewModel";
import { UserGroupsView } from "../UserGroupsView";

let capturedConfig: CrudConfig<UserGroupListItem> | null = null;

vi.mock("@core/crud", () => ({
  GenericCrudView: ({ config }: { config: CrudConfig<UserGroupListItem> }) => {
    capturedConfig = config;
    return <div data-testid="mock-user-groups-crud" />;
  },
  CellIdentity: () => null,
  CellNumeric: () => null,
  CellStatusDot: () => null,
}));

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({ t: (key: string) => key, language: "en" }),
}));

vi.mock("@core/hooks/use-module-locales", () => ({
  useModuleLocales: vi.fn(),
}));

vi.mock("@core/hooks/use-permission", () => ({
  usePermissions: () => ({
    isPlatformSuperAdmin: false,
  }),
}));

vi.mock("@core/routing/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

vi.mock("../../viewmodels/useUserGroupsViewModel", () => ({
  useUserGroupsViewModel: () => ({
    vm: {
      openEditModal: vi.fn(),
    },
    getConfigBase: () => ({
      createFields: [],
      editFields: [],
      createInitialValues: {},
      editInitialValues: vi.fn(),
      getItemDisplayName: vi.fn(),
      deleteService: vi.fn(),
      permissions: {
        canView: SYSTEM_PERMISSIONS.USER_GROUPS_VIEW,
        canCreate: SYSTEM_PERMISSIONS.USER_GROUPS_CREATE,
        canUpdate: SYSTEM_PERMISSIONS.USER_GROUPS_UPDATE,
        canDelete: SYSTEM_PERMISSIONS.USER_GROUPS_DELETE,
      },
    }),
    handleToggleActive: vi.fn(),
    handleBulkActivate: vi.fn(),
    handleBulkDeactivate: vi.fn(),
    handleBulkDelete: vi.fn(),
    triggerDelete: vi.fn(),
    triggerStatus: vi.fn(),
    deleteDialog: { open: false, ids: [], isPending: false },
    setDeleteDialog: vi.fn(),
    statusDialog: { open: false, ids: [], isActive: true, isPending: false },
    setStatusDialog: vi.fn(),
    confirmDelete: vi.fn(),
    confirmStatus: vi.fn(),
  }),
}));

vi.mock("../../components/CascadeDeleteDialog", () => ({
  CascadeDeleteDialog: () => null,
}));

vi.mock("../../components/CascadeStatusDialog", () => ({
  CascadeStatusDialog: () => null,
}));

describe("UserGroupsView permission gating", () => {
  beforeEach(() => {
    capturedConfig = null;
  });

  it("enforces USER_GROUPS_UPDATE and USER_GROUPS_DELETE on all bulk and row mutating actions", () => {
    render(<UserGroupsView />);

    expect(capturedConfig).not.toBeNull();

    const bulkByLabel = new Map(
      (capturedConfig!.bulkActions ?? []).map((action) => [
        action.label,
        action.requiredPermission,
      ]),
    );
    expect(bulkByLabel.get("common.activate")).toBe(SYSTEM_PERMISSIONS.USER_GROUPS_UPDATE);
    expect(bulkByLabel.get("common.deactivate")).toBe(SYSTEM_PERMISSIONS.USER_GROUPS_UPDATE);
    expect(bulkByLabel.get("common.delete")).toBe(SYSTEM_PERMISSIONS.USER_GROUPS_DELETE);

    const rowActions = capturedConfig!.getActions?.({} as never, (k: string) => k, vi.fn()) ?? [];
    const rowByLabel = new Map(
      rowActions.map((action) => [action.label, action.requiredPermission]),
    );
    expect(rowByLabel.get("common.edit")).toBe(SYSTEM_PERMISSIONS.USER_GROUPS_UPDATE);
    expect(rowByLabel.get("admin.toggleStatus")).toBe(SYSTEM_PERMISSIONS.USER_GROUPS_UPDATE);
    expect(rowByLabel.get("common.delete")).toBe(SYSTEM_PERMISSIONS.USER_GROUPS_DELETE);
  });
});
