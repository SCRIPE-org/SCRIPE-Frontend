import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import React from "react";
import { SYSTEM_PERMISSIONS } from "@core/common/types/permissions";
import { useInventoryViewModel } from "../inventory/src/presentation/viewmodels/useInventoryViewModel";
import { useDsrViewModel } from "../dsr/src/presentation/viewmodels/useDsrViewModel";

const grantedPermissions = new Set<string>();

vi.mock("@core/routing/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => "/compliance",
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({ t: (k: string) => k, language: "en", direction: "ltr" }),
}));

vi.mock("@core/hooks/use-enhanced-toast", () => ({
  useEnhancedToast: () => ({ success: vi.fn(), error: vi.fn(), warning: vi.fn(), info: vi.fn() }),
}));

vi.mock("@core/hooks/use-permissions", () => ({
  usePermissions: () => ({
    hasPermission: (code: string) => grantedPermissions.has(code),
  }),
}));

vi.mock("@core/store/useAppStore", () => ({
  useAppStore: (selector: (s: unknown) => unknown) =>
    selector({
      tenantCode: "ahly",
      restrictedFields: { compliance_data_inventory: ["IsErasable"] },
      user: { activeTenantCode: "ahly", activeTenantId: "t-1", tenantCode: "ahly" },
    }),
}));

vi.mock("@core/crud/hooks/useCrudViewModel", () => ({
  useCrudViewModel: () => ({
    items: [],
    loading: false,
    error: null,
    refreshItems: vi.fn(),
  }),
}));

vi.mock("@modules/compliance/di", () => ({
  complianceContainer: {
    inventoryRepository: { getAll: vi.fn(), create: vi.fn(), update: vi.fn(), delete: vi.fn() },
    dsrRepository: {
      getAll: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      approve: vi.fn(),
      reject: vi.fn(),
    },
  },
}));

describe("Compliance viewModels explicit canView permission resolution", () => {
  beforeEach(() => {
    grantedPermissions.clear();
  });

  it("gates Inventory canView with COMPLIANCE_DATA_INVENTORY_VIEW instead of non-existent compliance.view", () => {
    const queryClient = new QueryClient();
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );

    const denied = renderHook(() => useInventoryViewModel(), { wrapper });
    expect(denied.result.current.getConfigBase().permissions?.canView).toBe(false);

    grantedPermissions.add(SYSTEM_PERMISSIONS.COMPLIANCE_DATA_INVENTORY_VIEW);
    const allowed = renderHook(() => useInventoryViewModel(), { wrapper });
    expect(allowed.result.current.getConfigBase().permissions?.canView).toBe(true);
    expect(allowed.result.current.getConfigBase().permissions?.canCreate).toBe(false);
    expect(allowed.result.current.getConfigBase().permissions?.canUpdate).toBe(false);
  });

  it("gates DSR canView with COMPLIANCE_DSR_VIEW instead of non-existent compliance.view", () => {
    const queryClient = new QueryClient();
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );

    const denied = renderHook(() => useDsrViewModel(), { wrapper });
    expect(denied.result.current.getConfigBase().permissions?.canView).toBe(false);

    grantedPermissions.add(SYSTEM_PERMISSIONS.COMPLIANCE_DSR_VIEW);
    const allowed = renderHook(() => useDsrViewModel(), { wrapper });
    expect(allowed.result.current.getConfigBase().permissions?.canView).toBe(true);
  });
});
