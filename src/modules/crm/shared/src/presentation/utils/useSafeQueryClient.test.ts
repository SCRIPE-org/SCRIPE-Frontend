import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useAppStore } from "@core/store/useAppStore";
import { User } from "@modules/auth/core/domain/entities/User";
import { getCrmClientScopeKey } from "../stores/useCrmClientPrefsStore";
import { useCrmTenantScope } from "./useSafeQueryClient";

vi.mock("@core/providers/tenant-context-provider", () => ({
  useCurrentTenantId: () => "tenant-alpha",
  useOptionalTenantContext: () => ({
    currentTenant: { id: "tenant-alpha", name: "Tenant Alpha" },
    isInTenantWorld: true,
    breadcrumbs: [],
    enterTenantWorld: vi.fn(),
    exitTenantWorld: vi.fn(),
    navigateToBreadcrumb: vi.fn(),
    canEnterTenantWorld: true,
  }),
}));

describe("CRM persisted user-ID namespace preservation & 5-plane cacheScope", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    useAppStore.setState({
      user: new User({
        id: "user-immutable-42",
        username: "alice",
        firstName: "Alice",
        lastName: "Admin",
        phoneNumber: "+1000000000",
        adminTypeName: "Admin",
        email: "alice@scripe.test",
        tenantId: "tenant-alpha",
      }),
      isAuthenticated: true,
      isAuthTransitioning: false,
      _hasHydrated: true,
      permissions: ["CRM.Deals.Read"],
      roles: [],
      restrictedFields: {},
    });
  });

  it("preserves immutable user.id in persisted scope keys while encoding effective actor in cacheScope", () => {
    const { result } = renderHook(() => useCrmTenantScope());

    expect(result.current.isScopeReady).toBe(true);
    expect(result.current.tenantId).toBe("tenant-alpha");
    expect(result.current.userId).toBe("user-immutable-42");
    expect(result.current.scopeKey).toBe("tenant-alpha:user-immutable-42");
    expect(result.current.cacheScope).toContain("t:tenant-alpha|a:alice");
    expect(getCrmClientScopeKey()).toBe("tenant-alpha:user-immutable-42");
  });
});
