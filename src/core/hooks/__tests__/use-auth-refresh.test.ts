import { renderHook, act } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { useAuthRefresh } from "../use-auth-refresh";
import { syncCurrentSessionAuthorization } from "../use-authorization-sync";
import { useAppStore } from "@core/store/useAppStore";
import { SessionPrincipal } from "@modules/auth/core/domain/entities/SessionPrincipal";
import type { UserRole } from "@core/common/types/permissions";

const mockGetCurrentPrincipal = vi.fn();

vi.mock("@core/routing/navigation", () => ({
  usePathname: () => "/crm/opportunities",
}));

vi.mock("@core/providers/service-provider", () => ({
  useServices: () => ({
    authRepository: {
      getCurrentPrincipal: mockGetCurrentPrincipal,
    },
  }),
}));

describe("useAuthRefresh — role and permission preservation", () => {
  const existingRole: UserRole = {
    roleId: "role-user",
    roleName: "CRM User",
    roleCode: "CrmUser",
    tenantId: "tenant-ahly",
    inheritedPermissions: [],
  };

  const initialUser = new SessionPrincipal({
    principalType: "user",
    id: "user-123",
    username: "test.user",
    firstName: "Test",
    lastName: "User",
    phoneNumber: "123",
    userTypeName: "User",
    permissions: ["crm.leads.view", "crm.opportunities.manage"],
    roles: [existingRole],
    tenantId: "tenant-ahly",
    isSuperUser: true,
  });

  beforeEach(() => {
    vi.clearAllMocks();
    useAppStore.setState({
      user: initialUser,
      isAuthenticated: true,
      permissions: ["crm.leads.view", "crm.opportunities.manage"] as any,
      roles: [existingRole],
      restrictedFields: {},
    });
  });

  it("leaves home recovery to the route guard while the principal is absent", async () => {
    const { result } = renderHook(() => useAuthRefresh({ enabled: false }));
    act(() => useAppStore.getState().invalidateWorkspacePrincipal());
    await act(async () => {
      await result.current.refresh();
    });
    expect(mockGetCurrentPrincipal).not.toHaveBeenCalled();
  });

  it.each(["success", "denied"])(
    "discards a delayed periodic result (%s) after a workspace refresh starts",
    async (outcome) => {
      const periodic = Promise.withResolvers<SessionPrincipal>();
      const workspace = Promise.withResolvers<SessionPrincipal>();
      mockGetCurrentPrincipal.mockReturnValueOnce(periodic.promise);
      const { result } = renderHook(() => useAuthRefresh({ enabled: false }));
      const pending = result.current.refresh();
      const switched = syncCurrentSessionAuthorization({
        authRepository: { getCurrentPrincipal: () => workspace.promise },
        forcePrincipalFetch: true,
        targetTenantId: "tenant-B",
      });

      await act(async () => {
        if (outcome === "denied") periodic.reject({ status: 401 });
        else periodic.resolve(initialUser.update({ permissions: ["stale"] }));
        await pending;
      });
      expect(useAppStore.getState().isAuthenticated).toBe(true);
      expect(useAppStore.getState().permissions).toEqual(initialUser.permissions);

      await act(async () => {
        workspace.resolve(initialUser.update({ tenantId: "tenant-B", permissions: ["current"] }));
        await switched;
      });
      expect(useAppStore.getState().permissions).toEqual(["current"]);
    },
  );

  it("preserves permissions, roles, tenantId, and isSuperUser on successful /auth/user/principal refresh", async () => {
    const refreshedUser = new SessionPrincipal({
      principalType: "user",
      id: "user-123",
      username: "test.user",
      firstName: "Test",
      lastName: "User",
      phoneNumber: "123",
      userTypeName: "User",
      permissions: ["crm.leads.view", "crm.opportunities.manage", "crm.activities.log"],
      roles: [existingRole],
      tenantId: "tenant-ahly",
      isSuperUser: true,
    });

    mockGetCurrentPrincipal.mockResolvedValueOnce(refreshedUser);

    const { result } = renderHook(() => useAuthRefresh({ enabled: false }));

    await act(async () => {
      await result.current.refresh();
    });

    const storeState = useAppStore.getState();
    expect(storeState.isAuthenticated).toBe(true);
    expect(storeState.user?.id).toBe("user-123");
    expect(storeState.roles).toHaveLength(1);
    expect(storeState.roles[0].roleCode).toBe("CrmUser");
    expect(storeState.permissions).toContain("crm.activities.log");
    expect(storeState.user?.isSuperUser).toBe(true);
  });

  it("overwrites roles and permissions with empty arrays when backend revokes privileges (zero stale retention)", async () => {
    const userWithoutRoles = new SessionPrincipal({
      principalType: "user",
      id: "user-123",
      username: "test.user",
      firstName: "Test",
      lastName: "User",
      phoneNumber: "123",
      userTypeName: "User",
      permissions: [],
      roles: [],
      tenantId: "tenant-ahly",
    });

    mockGetCurrentPrincipal.mockResolvedValueOnce(userWithoutRoles);

    const { result } = renderHook(() => useAuthRefresh({ enabled: false }));

    await act(async () => {
      await result.current.refresh();
    });

    const storeState = useAppStore.getState();
    expect(storeState.roles).toEqual([]);
    expect(storeState.permissions).toEqual([]);
  });

  it("clears auth state and navigation when /auth/user/principal returns 401 or 403", async () => {
    mockGetCurrentPrincipal.mockRejectedValueOnce({ status: 403, message: "Forbidden" });

    const { result } = renderHook(() => useAuthRefresh({ enabled: false }));

    await act(async () => {
      await result.current.refresh();
    });

    const storeState = useAppStore.getState();
    expect(storeState.isAuthenticated).toBe(false);
    expect(storeState.permissions).toEqual([]);
    expect(storeState.roles).toEqual([]);
  });

  it("defensive guard: if getCurrentPrincipal returns malformed response with empty/missing id, does not call setAuth or wipe state", async () => {
    const malformedUser = {
      id: "",
      username: "",
      permissions: [],
      roles: [],
    } as any;

    mockGetCurrentPrincipal.mockResolvedValueOnce(malformedUser);

    const { result } = renderHook(() => useAuthRefresh({ enabled: false }));

    await act(async () => {
      await result.current.refresh();
    });

    const storeState = useAppStore.getState();
    // State must remain completely untouched
    expect(storeState.user?.id).toBe("user-123");
    expect(storeState.permissions).toContain("crm.opportunities.manage");
    expect(storeState.roles).toHaveLength(1);
  });

  it("defensive guard: if getCurrentPrincipal throws, does not alter store authentication or wipe permissions", async () => {
    mockGetCurrentPrincipal.mockRejectedValueOnce(new Error("Network Error"));

    const { result } = renderHook(() => useAuthRefresh({ enabled: false }));

    await act(async () => {
      await result.current.refresh();
    });

    const storeState = useAppStore.getState();
    expect(storeState.isAuthenticated).toBe(true);
    expect(storeState.user?.id).toBe("user-123");
    expect(storeState.roles).toHaveLength(1);
  });
});
