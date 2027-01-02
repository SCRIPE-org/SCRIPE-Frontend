import React from "react";
import { act, renderHook } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getActivePrincipalKey, setActivePrincipalKey } from "@core/common/active-principal";
import { secureTokenService } from "@core/common/secure-token-service";
import { useAppStore } from "@core/store/useAppStore";
import { useSudoStore } from "@core/store/useSudoStore";
import { usePatOneTimeSecretStore } from "@core/store/usePatOneTimeSecretStore";

const {
  mockPush,
  mockToastSuccess,
  mockToastError,
  mockOperationError,
  mockClearNavigationCaches,
  mockImpersonate,
  mockStopImpersonation,
  mockLogout,
  mockBridgeRepo,
} = vi.hoisted(() => {
  const mockImpersonate = vi.fn();
  const mockStopImpersonation = vi.fn();
  const mockLogout = vi.fn();
  return {
    mockPush: vi.fn(),
    mockToastSuccess: vi.fn(),
    mockToastError: vi.fn(),
    mockOperationError: vi.fn(),
    mockClearNavigationCaches: vi.fn(),
    mockImpersonate,
    mockStopImpersonation,
    mockLogout,
    mockBridgeRepo: vi.fn(),
  };
});

let optionalAuthRepository: {
  impersonate: typeof mockImpersonate;
  stopImpersonation: typeof mockStopImpersonation;
  logout: typeof mockLogout;
} | null = {
  impersonate: mockImpersonate,
  stopImpersonation: mockStopImpersonation,
  logout: mockLogout,
};

vi.mock("@core/routing/navigation", () => ({
  useRouter: () => ({ push: mockPush }),
}));

vi.mock("@core/providers/service-provider", () => ({
  useOptionalServices: () =>
    optionalAuthRepository ? { authRepository: optionalAuthRepository } : null,
}));

vi.mock("@core/services/module-bridges", () => ({
  resolveAuthBridgeRepository: mockBridgeRepo,
}));

vi.mock("@core/navigation", () => ({
  clearNavigationCaches: mockClearNavigationCaches,
}));

vi.mock("@core/hooks/use-enhanced-toast", () => ({
  useEnhancedToast: () => ({
    success: mockToastSuccess,
    error: mockToastError,
    operationError: mockOperationError,
  }),
}));

vi.mock("@core/common/origin-routing", () => ({
  getAuthServiceBaseUrl: () => "https://auth.scripe.test",
  isPlatformDomain: () => true,
}));

import { authBroadcast } from "@core/common/broadcast-auth";
import { useCoreImpersonation, useCoreLogout } from "../use-auth-bridge";

function createWrapper() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
}

describe("use-auth-bridge (FE-039 decoupled hooks)", () => {
  const originalLocation = window.location;

  beforeEach(() => {
    vi.clearAllMocks();
    sessionStorage.clear();
    localStorage.clear();
    optionalAuthRepository = {
      impersonate: mockImpersonate,
      stopImpersonation: mockStopImpersonation,
      logout: mockLogout,
    };
    mockImpersonate.mockResolvedValue(undefined);
    mockStopImpersonation.mockResolvedValue(undefined);
    mockLogout.mockResolvedValue(undefined);
    mockBridgeRepo.mockResolvedValue({
      impersonate: mockImpersonate,
      stopImpersonation: mockStopImpersonation,
      logout: mockLogout,
    });
    Object.defineProperty(window, "location", {
      configurable: true,
      writable: true,
      value: {
        ...originalLocation,
        origin: "https://app.scripe.test",
        hostname: "app.scripe.test",
        href: "https://app.scripe.test/hub",
      },
    });
    useAppStore.setState({
      principalType: "user",
      user: {
        id: "user-1",
        username: "user",
        firstName: "Seif",
        lastName: "User",
        phoneNumber: "+201000000000",
        userTypeName: "SuperUser",
        fullName: "Seif User",
        displayName: "Seif User",
        principalType: "user",
        isOperationalUser: true,
      },
      isAuthenticated: true,
      tenantCode: "ahly",
    });
  });

  afterEach(() => {
    Object.defineProperty(window, "location", {
      configurable: true,
      writable: true,
      value: originalLocation,
    });
  });

  it("starts and stops impersonation via ServiceProvider authRepository and clears navigation caches", async () => {
    const { result } = renderHook(() => useCoreImpersonation(), { wrapper: createWrapper() });

    await act(async () => {
      await result.current.startImpersonation("user-target-2");
    });

    expect(mockImpersonate).toHaveBeenCalledWith("user-target-2");
    expect(mockClearNavigationCaches).toHaveBeenCalledTimes(1);
    expect(mockToastSuccess).toHaveBeenCalled();

    await act(async () => {
      await result.current.stopImpersonation();
    });

    expect(mockStopImpersonation).toHaveBeenCalledTimes(1);
    expect(mockClearNavigationCaches).toHaveBeenCalledTimes(2);
  });

  it("falls back to resolveAuthBridgeRepository when mounted without ServiceProvider and reacts to broadcast", async () => {
    optionalAuthRepository = null;
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
    });
    const invalidateSpy = vi.spyOn(client, "invalidateQueries");
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );

    let capturedBroadcastCallback: ((type: "start" | "stop") => void) | null = null;
    const onImpersonationSpy = vi
      .spyOn(authBroadcast, "onImpersonation")
      .mockImplementation((callback) => {
        capturedBroadcastCallback = callback;
        return () => {
          if (capturedBroadcastCallback === callback) {
            capturedBroadcastCallback = null;
          }
        };
      });

    try {
      const { result, unmount } = renderHook(() => useCoreImpersonation(), { wrapper });

      await act(async () => {
        await result.current.startImpersonation("user-fallback");
      });

      expect(mockBridgeRepo).toHaveBeenCalledTimes(1);
      expect(mockImpersonate).toHaveBeenCalledWith("user-fallback");
      expect(result.current.isImpersonating).toBe(true);
      expect(mockClearNavigationCaches).toHaveBeenCalledTimes(1);
      expect(capturedBroadcastCallback).toBeTypeOf("function");

      act(() => {
        capturedBroadcastCallback?.("stop");
      });

      expect(result.current.isImpersonating).toBe(false);
      expect(mockClearNavigationCaches).toHaveBeenCalledTimes(2);
      expect(invalidateSpy).toHaveBeenCalledTimes(1);

      unmount();
      expect(capturedBroadcastCallback).toBeNull();
    } finally {
      onImpersonationSpy.mockRestore();
      invalidateSpy.mockRestore();
    }
  });

  it("revokes session, resets sudo & PAT stores, clears app store, and routes safely on useCoreLogout", async () => {
    useSudoStore.getState().markVerified({
      sudoToken: "sudo-tok",
      expiresAtUtc: new Date(Date.now() + 60_000).toISOString(),
      methodUsed: "password",
    });
    usePatOneTimeSecretStore.getState().setPendingReceipt({
      tokenId: "pat-1",
      tokenName: "Token",
      plainTextSecret: "scr_secret",
      fingerprintOrPrefix: "scr_",
      isRotated: false,
      ownerUserId: "user-1",
    });

    const { result } = renderHook(() => useCoreLogout(), { wrapper: createWrapper() });

    await act(async () => {
      await result.current.logout();
    });

    expect(mockLogout).toHaveBeenCalledWith("app");
    expect(useSudoStore.getState().isActive).toBe(false);
    expect(usePatOneTimeSecretStore.getState().pendingReceipt).toBeNull();
    expect(useAppStore.getState().user).toBeNull();
    expect(mockPush).toHaveBeenCalledWith("/login?_tenant=ahly&logged_out=1");
  });

  it("supports central SSO logout redirect via handleLogout/logoutScope", async () => {
    const { result } = renderHook(() => useCoreLogout(), { wrapper: createWrapper() });

    await act(async () => {
      await result.current.handleLogout(undefined, { logoutScope: "central" });
    });

    expect(mockLogout).toHaveBeenCalledWith("central");
    expect(window.location.href).toBe("https://auth.scripe.test/login?logged_out=1");
  });

  it("throws into onError with toast and peer broadcast when AuthRepository is unavailable on useCoreLogout", async () => {
    optionalAuthRepository = null;
    mockBridgeRepo.mockResolvedValue(null);
    secureTokenService.setAccessToken("active-jwt-token");
    setActivePrincipalKey("v2:user:tenant-1:user-1");
    useAppStore.setState({
      principalType: "user",
      user: {
        id: "user-1",
        tenantId: "tenant-1",
        username: "user",
        firstName: "Seif",
        lastName: "User",
        phoneNumber: "+201000000000",
        userTypeName: "SuperUser",
        fullName: "Seif User",
        displayName: "Seif User",
        principalType: "user",
        isOperationalUser: true,
      },
      isAuthenticated: true,
      tenantCode: "ahly",
    });

    const broadcastLogoutSpy = vi.spyOn(authBroadcast, "broadcastLogout");
    try {
      const { result } = renderHook(() => useCoreLogout(), { wrapper: createWrapper() });

      await act(async () => {
        await result.current.logout();
      });

      expect(mockBridgeRepo).toHaveBeenCalledTimes(1);
      expect(mockLogout).not.toHaveBeenCalled();
      expect(secureTokenService.hasToken()).toBe(false);
      expect(getActivePrincipalKey()).toBeNull();
      expect(mockClearNavigationCaches).toHaveBeenCalledTimes(1);
      expect(broadcastLogoutSpy).toHaveBeenCalledWith({
        origin: "https://app.scripe.test",
        tenantId: "tenant-1",
        tenantCode: "ahly",
        principalId: "user-1",
        principalType: "user",
        logoutScope: "app",
      });
      expect(useAppStore.getState().user).toBeNull();
      expect(mockPush).toHaveBeenCalledWith("/login?_tenant=ahly&logged_out=1");
      expect(mockOperationError).toHaveBeenCalledWith(
        "Logout",
        undefined,
        "Authentication repository is unavailable",
      );
    } finally {
      broadcastLogoutSpy.mockRestore();
      secureTokenService.clearTokens();
    }
  });

  it("hydrates impersonation state from server principal in a fresh tab with empty sessionStorage and resets on logout", () => {
    sessionStorage.clear();
    useAppStore.setState({
      isAuthenticated: true,
      user: {
        id: "target-user-1",
        username: "target",
        firstName: "Target",
        lastName: "User",
        phoneNumber: "",
        userTypeName: "User",
        fullName: "Target User",
        displayName: "Target User",
        principalType: "user",
        isOperationalUser: true,
        isImpersonating: true,
        impersonatorUserId: "enc-admin-1",
        impersonatorUsername: "admin",
        impersonationExpiresAtUtc: "2027-01-02T12:00:00Z",
      },
    });

    const { result } = renderHook(() => useCoreImpersonation(), { wrapper: createWrapper() });
    expect(result.current.isImpersonating).toBe(true);
    expect(result.current.impersonatorUsername).toBe("admin");
    expect(result.current.impersonationExpiresAtUtc).toBe("2027-01-02T12:00:00Z");

    act(() => {
      useAppStore.getState().logout();
    });

    expect(result.current.isImpersonating).toBe(false);
    expect(result.current.impersonatorUsername).toBeNull();
  });

  it("treats server user.isImpersonating === false as authoritative and clears stale sessionStorage flag", () => {
    sessionStorage.setItem("scr_impersonating", "true");
    useAppStore.setState({
      isAuthenticated: true,
      user: {
        id: "user-1",
        username: "admin",
        firstName: "Super",
        lastName: "Admin",
        phoneNumber: "",
        userTypeName: "SuperUser",
        fullName: "Super Admin",
        displayName: "Super Admin",
        principalType: "user",
        isOperationalUser: true,
        isImpersonating: false,
      },
    });

    const { result } = renderHook(() => useCoreImpersonation(), { wrapper: createWrapper() });
    expect(result.current.isImpersonating).toBe(false);
    expect(sessionStorage.getItem("scr_impersonating")).toBeNull();
  });
});
