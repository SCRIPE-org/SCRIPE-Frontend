import React from "react";
import { act, renderHook } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { STORAGE_KEYS } from "@core/config/storage-keys";
import { useAppStore } from "@core/store/useAppStore";
import {
  TenantContextProvider,
  useTenantContext,
} from "@core/providers/tenant-context-provider";
import { broadcastTenantContext } from "@core/services/api-factory";
import { runSessionCleanupCallbacks } from "@core/common/session-cleanup-registry";
import type { SessionProfile } from "@core/common/types/session-profile.types";

const mockSetTenantContext = vi.fn();
const mockApiService = { setTenantContext: mockSetTenantContext };
const mockAuthRepository = {};
const mockServices = {
  apiService: mockApiService,
  authRepository: mockAuthRepository,
};
const mockHasPermission = vi.fn(() => false);
const mockPermissions = {
  hasPermission: mockHasPermission,
};

vi.mock("@core/services/api-factory", () => ({
  broadcastTenantContext: vi.fn(),
}));

vi.mock("@core/providers/service-provider", () => ({
  useServices: () => mockServices,
}));

vi.mock("@core/providers/permission-provider", () => ({
  usePermissions: () => mockPermissions,
}));

vi.mock("@core/navigation", () => ({
  clearNavigationCaches: vi.fn(),
}));

describe("TenantContextProvider lifecycle and hydration safety", () => {
  const sampleTenant = { id: "tenant-ahly", name: "Al-Ahly Sports Academy" };
  let queryClient: QueryClient;

  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      <TenantContextProvider>{children}</TenantContextProvider>
    </QueryClientProvider>
  );

  beforeEach(() => {
    vi.clearAllMocks();
    mockHasPermission.mockReturnValue(false);
    window.localStorage.clear();
    window.sessionStorage.clear();
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
  });

  afterEach(() => {
    queryClient.clear();
  });

  it("does NOT evict stored scr_tenant_ctx while principal is still hydrating (user === null)", () => {
    window.sessionStorage.setItem(STORAGE_KEYS.tenant_context, JSON.stringify(sampleTenant));
    useAppStore.setState({
      _hasHydrated: true,
      isAuthenticated: true,
      user: null,
      isAuthTransitioning: false,
      permissions: [],
      roles: [],
    });

    const { result } = renderHook(() => useTenantContext(), { wrapper });

    expect(result.current.currentTenant).toMatchObject(sampleTenant);
    expect(window.sessionStorage.getItem(STORAGE_KEYS.tenant_context)).not.toBeNull();
  });

  it("clears React state, sessionStorage, and broadcasted header on logout cleanup callback", () => {
    const adminUser: SessionProfile = {
      id: "admin-1",
      username: "admin",
      firstName: "Super",
      lastName: "Admin",
      phoneNumber: "",
      userTypeName: "System Super User",
      principalType: "user",
      tenantId: null,
      isSuperUser: true,
      isOperationalUser: true,
      fullName: "Super Admin",
      displayName: "Super Admin",
    };

    mockHasPermission.mockReturnValue(true);
    window.sessionStorage.setItem(STORAGE_KEYS.tenant_context, JSON.stringify(sampleTenant));
    useAppStore.setState({
      _hasHydrated: true,
      isAuthenticated: true,
      user: adminUser,
      isAuthTransitioning: false,
    });

    const { result } = renderHook(() => useTenantContext(), { wrapper });
    expect(result.current.currentTenant).toMatchObject(sampleTenant);
    act(() => {
      runSessionCleanupCallbacks();
    });

    expect(result.current.currentTenant).toBeNull();
    expect(result.current.isInTenantWorld).toBe(false);
    expect(window.sessionStorage.getItem(STORAGE_KEYS.tenant_context)).toBeNull();
    expect(broadcastTenantContext).toHaveBeenCalledWith(null);
  });

  it("clears React state when isAuthenticated flips false after hydration", () => {
    window.sessionStorage.setItem(STORAGE_KEYS.tenant_context, JSON.stringify(sampleTenant));
    useAppStore.setState({
      _hasHydrated: true,
      isAuthenticated: true,
      user: null,
      isAuthTransitioning: false,
    });

    const { result } = renderHook(() => useTenantContext(), { wrapper });
    expect(result.current.currentTenant).toMatchObject(sampleTenant);

    act(() => {
      useAppStore.setState({ isAuthenticated: false, user: null });
    });

    expect(result.current.currentTenant).toBeNull();
    expect(window.sessionStorage.getItem(STORAGE_KEYS.tenant_context)).toBeNull();
    expect(broadcastTenantContext).toHaveBeenCalledWith(null);
  });
});
