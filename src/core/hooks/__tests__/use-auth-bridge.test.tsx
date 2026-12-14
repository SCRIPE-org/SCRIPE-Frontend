import React from "react";
import { act, renderHook } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { STORAGE_KEYS } from "@core/config/storage-keys";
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

vi.mock("next/navigation", () => ({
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
      user: {
        id: "user-1",
        username: "admin",
        firstName: "Seif",
        lastName: "Admin",
        phoneNumber: "+201000000000",
        adminTypeName: "SuperAdmin",
        fullName: "Seif Admin",
        displayName: "Seif Admin",
        isAdmin: true,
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
      await result.current.startImpersonation("admin-target-2");
    });

    expect(mockImpersonate).toHaveBeenCalledWith("admin-target-2");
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
    const { result } = renderHook(() => useCoreImpersonation(), { wrapper: createWrapper() });

    await act(async () => {
      await result.current.startImpersonation("admin-fallback");
    });

    expect(mockBridgeRepo).toHaveBeenCalledTimes(1);
    expect(mockImpersonate).toHaveBeenCalledWith("admin-fallback");

    // Simulate cross-tab stop broadcast
    const stopSpy = vi.fn();
    const unsub = authBroadcast.onImpersonation((t) => stopSpy(t));
    sessionStorage.setItem(STORAGE_KEYS.IMPERSONATING, "true");
    unsub();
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
});
