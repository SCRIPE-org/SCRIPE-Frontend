import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useAppStore } from "@core/store/useAppStore";
import {
  getActivePrincipalKey,
  parseActivePrincipalKey,
  setActivePrincipalKey,
} from "@core/common/active-principal";
import { authBroadcast } from "@core/common/broadcast-auth";
import { secureTokenService } from "@core/common/secure-token-service";
import { STORAGE_KEYS } from "@core/config/storage-keys";
import { buildRequestSecurityHeaders } from "@core/services/api/request-security";
import { postCustomDomainSessionRelay } from "@core/services/custom-domain-relay-client";
import type { SessionProfile } from "@core/common/types/session-profile.types";

describe("impersonation session transition reload & key promotion", () => {
  beforeEach(() => {
    const storage = new Map<string, string>();
    vi.mocked(window.localStorage.getItem).mockImplementation((key) => storage.get(key) ?? null);
    vi.mocked(window.localStorage.setItem).mockImplementation((key, value) => {
      storage.set(key, String(value));
    });
    vi.mocked(window.localStorage.removeItem).mockImplementation((key) => {
      storage.delete(key);
    });
    vi.mocked(window.localStorage.clear).mockImplementation(() => {
      storage.clear();
    });
    window.localStorage.clear();
    window.sessionStorage.clear();
    useAppStore.getState().logout();
  });

  afterEach(() => {
    vi.mocked(window.localStorage.getItem).mockReset();
    vi.mocked(window.localStorage.setItem).mockReset();
    vi.mocked(window.localStorage.removeItem).mockReset();
    vi.mocked(window.localStorage.clear).mockReset();
  });

  it("preserves knownSession across reload via pending transition marker and promotes key on setAuth", () => {
    const adminProfile: SessionProfile = {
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

    useAppStore.getState().setAuth(adminProfile, ["*"], [], true, "user");
    expect(useAppStore.getState().isAuthenticated).toBe(true);

    // Begin impersonation transition — mints a versioned transition key in sessionStorage
    useAppStore.getState().beginSessionTransition();
    const transitionKey = getActivePrincipalKey();
    expect(transitionKey).not.toBeNull();
    expect(parseActivePrincipalKey(transitionKey)?.principalId.startsWith("transition-")).toBe(
      true,
    );

    const rawPersisted = window.localStorage.getItem(STORAGE_KEYS.APP_STORE);
    expect(rawPersisted).not.toBeNull();
    const parsed = JSON.parse(rawPersisted!) as { state: Record<string, unknown> };
    expect(parsed.state.pendingWorkspaceKey).toBe(transitionKey);
    expect(parsed.state.principalType).toBe("user");
    expect(parsed.state.isAuthenticated).toBe(true);

    // Simulate page reload merge logic
    const merge = useAppStore.persist.getOptions().merge!;
    const rehydrated = merge(parsed.state, useAppStore.getState()) as ReturnType<
      typeof useAppStore.getState
    >;
    expect(rehydrated.isAuthenticated).toBe(true);
    expect(rehydrated.user).toBeNull();
    expect(rehydrated.principalType).toBe("user");

    // When backend returns the impersonated principal, setAuth promotes transition-* to the real key
    const targetProfile: SessionProfile = {
      id: "target-99",
      username: "coach_ahly",
      firstName: "Coach",
      lastName: "Ahly",
      phoneNumber: "",
      userTypeName: "User",
      principalType: "user",
      tenantId: "tenant-ahly",
      isSuperUser: false,
      isImpersonating: true,
      impersonatorUserId: "enc-admin-1",
      isOperationalUser: true,
      fullName: "Coach Ahly",
      displayName: "Coach Ahly",
    };

    useAppStore.getState().setAuth(targetProfile, ["venues.view"], [], false, "user");
    const promotedKey = getActivePrincipalKey();
    expect(promotedKey).toBe("v2:user:tenant-ahly:target-99");
    expect(parseActivePrincipalKey(promotedKey)?.principalId.startsWith("transition-")).toBe(false);
  });

  it("preserves origin-wide scr_auth_state cookie when a sibling tab logs out during transition and avoids stale scr_impersonating", async () => {
    // Tab 2 holds its own principal in memory
    setActivePrincipalKey("v2:user:tenant-ahly:tab2-user");
    useAppStore.setState({
      isAuthenticated: true,
      principalType: "user",
      user: {
        id: "tab2-user",
        username: "tab2",
        firstName: "Tab",
        lastName: "Two",
        phoneNumber: "",
        userTypeName: "User",
        principalType: "user",
        tenantId: "tenant-ahly",
        isOperationalUser: true,
        fullName: "Tab Two",
        displayName: "Tab Two",
      },
      verificationId: "tab2-ver",
    });

    // Tab 1 writes a pending transition marker to shared localStorage and sets scr_auth_state=true
    window.localStorage.setItem(
      STORAGE_KEYS.APP_STORE,
      JSON.stringify({
        version: 2,
        state: {
          user: null,
          principalType: "user",
          isAuthenticated: true,
          pendingWorkspaceKey: "v2:user:platform:transition-tab1-uuid",
          permissions: [],
          roles: [],
          restrictedFields: {},
        },
      }),
    );
    document.cookie = `${STORAGE_KEYS.scr_auth_state}=true; path=/`;

    useAppStore.getState().logout();
    expect(document.cookie).toContain(`${STORAGE_KEYS.scr_auth_state}=true`);

    // IMPERSONATION_START broadcast must NOT stamp scr_impersonating=true onto logged-out sibling tab
    window.sessionStorage.setItem(STORAGE_KEYS.IMPERSONATING, "true");
    (
      authBroadcast as unknown as {
        handleMessage: (event: { type: string; scope?: { origin?: string } }) => void;
      }
    ).handleMessage({
      type: "IMPERSONATION_START",
      scope: { origin: window.location.origin },
    });
    expect(window.sessionStorage.getItem(STORAGE_KEYS.IMPERSONATING)).toBeNull();

    // Stop-impersonation omits stale X-Tenant-Context in both request-security and custom-domain relay while keeping Bearer auth
    const directHeaders = buildRequestSecurityHeaders({
      tenantContextId: "tenant-ahly",
      url: "/api/v1/auth/user/stop-impersonation",
      isMutating: true,
    });
    expect(directHeaders["X-Tenant-Context"]).toBeUndefined();

    window.sessionStorage.setItem(
      STORAGE_KEYS.tenant_context,
      JSON.stringify({ id: "tenant-ahly", name: "Al-Ahly" }),
    );
    secureTokenService.setAccessToken("active-impersonation-jwt");
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );
    try {
      await postCustomDomainSessionRelay("/api/auth/session/establish", {
        mode: "stop-impersonation",
      });
      const [, init] = fetchSpy.mock.calls[0] ?? [];
      const sentHeaders = (init?.headers ?? {}) as Record<string, string>;
      expect(sentHeaders["X-Tenant-Context"]).toBeUndefined();
      expect(sentHeaders.Authorization).toBe("Bearer active-impersonation-jwt");
    } finally {
      fetchSpy.mockRestore();
      secureTokenService.clearTokens();
    }
  });
});
