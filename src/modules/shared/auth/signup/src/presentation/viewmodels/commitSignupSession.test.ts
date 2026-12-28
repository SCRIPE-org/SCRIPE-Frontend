import { afterEach, describe, expect, it, vi } from "vitest";
import { SessionPrincipal } from "@modules/auth/core/domain/entities/SessionPrincipal";
import {
  getSignInGeneration,
  resetSessionRefreshCoordinator,
} from "@core/auth/session-refresh-coordinator";
import { secureTokenService } from "@core/common/secure-token-service";
import {
  APP_STORAGE_VERSION,
  detectPrincipalDivergence,
  getActivePrincipalKey,
} from "@core/common/active-principal";
import { STORAGE_KEYS } from "@core/config/storage-keys";
import { useAppStore } from "@core/store/useAppStore";
import { commitSignupSession } from "./commitSignupSession";

const owner = new SessionPrincipal({
  id: "owner",
  username: "owner",
  tenantId: "org",
  principalType: "user",
  firstName: "Test",
  lastName: "Owner",
  userTypeName: "Owner",
  phoneNumber: "",
  permissions: ["users.view"],
});

describe("operational signup session", () => {
  afterEach(() => {
    vi.mocked(localStorage.setItem).mockReset();
    vi.restoreAllMocks();
    useAppStore.getState().logout();
    secureTokenService.clearTokens();
    resetSessionRefreshCoordinator();
  });
  it.each([true, false])(
    "commits a tenant owner from the signup response or its token (embedded=%s)",
    async (embedded) => {
      const getCurrentPrincipal = vi.fn().mockResolvedValue(owner);
      expect(
        await commitSignupSession(
          { accessToken: "issued", user: embedded ? owner : null },
          { getCurrentPrincipal },
          getSignInGeneration(),
        ),
      ).toBe("committed");
      if (embedded) expect(getCurrentPrincipal).not.toHaveBeenCalled();
      else expect(getCurrentPrincipal).toHaveBeenCalledWith("user", "issued");
      expect(secureTokenService.getAccessToken()).toBe("issued");
      expect(useAppStore.getState()).toMatchObject({
        principalType: "user",
        isAuthenticated: true,
        user: { id: "owner" },
        permissions: ["users.view"],
      });
      expect(getActivePrincipalKey()).toBe("v2:user:org:owner");
    },
  );
  it.each([
    null,
    owner.update({ id: "" }),
    owner.update({ tenantId: null }),
    new SessionPrincipal({ ...owner, principalType: "customer_account", permissions: [] }),
  ])("leaves the previous session intact when the profile cannot be verified", async (user) => {
    const getCurrentPrincipal = vi.fn().mockRejectedValue(new Error("unavailable"));
    const original = useAppStore.getState();
    secureTokenService.setAccessToken("existing");
    expect(
      await commitSignupSession(
        { accessToken: "issued", user },
        { getCurrentPrincipal },
        getSignInGeneration(),
      ),
    ).toBe("sign_in");
    expect(useAppStore.getState()).toBe(original);
    expect(secureTokenService.getAccessToken()).toBe("existing");
  });
  it("rejects empty tokens or a storage failure before publishing grants", async () => {
    const getCurrentPrincipal = vi.fn();
    const original = useAppStore.getState();
    const generation = getSignInGeneration();
    expect(
      await commitSignupSession(
        { accessToken: "", user: null },
        { getCurrentPrincipal },
        generation,
      ),
    ).toBe("sign_in");
    expect(getCurrentPrincipal).not.toHaveBeenCalled();
    vi.spyOn(secureTokenService, "setAccessToken").mockReturnValue(false);
    expect(
      await commitSignupSession(
        { accessToken: "issued", user: owner },
        { getCurrentPrincipal },
        generation,
      ),
    ).toBe("sign_in");
    expect(useAppStore.getState()).toBe(original);
  });
  it.each([false, true])(
    "publishes policy before grants even if persistence fails (%s)",
    async (fail) => {
      useAppStore.setState({
        tenantCode: "stale",
        mustChangePassword: true,
        subscriptionStatus: "PendingPayment",
        gracePhase: "stale",
        editionName: "stale",
        defaultRedirectPath: "/previous",
      });
      const expected = {
        user: owner,
        principalType: "user",
        permissions: ["users.view"],
        requireMfaEnrollment: true,
        tenantCode: "org",
        mustChangePassword: false,
        subscriptionStatus: null,
        gracePhase: null,
        editionName: null,
        defaultRedirectPath: "/",
      };
      const observed: unknown[] = [];
      const unsubscribe = useAppStore.subscribe((state) => {
        if (state.isAuthenticated) observed.push(state);
      });
      let writes = 0;
      vi.mocked(localStorage.setItem).mockImplementation((key) => {
        if (key === STORAGE_KEYS.APP_STORE) {
          writes++;
          if (fail) throw new DOMException("quota", "QuotaExceededError");
        }
      });
      try {
        const completed = {
          accessToken: "issued",
          user: owner,
          tenantCode: "org",
          requireMfaEnrollment: true,
          redirectUrl: "https://external.invalid/path",
        };
        expect(
          await commitSignupSession(
            completed,
            { getCurrentPrincipal: vi.fn() },
            getSignInGeneration(),
          ),
        ).toBe("committed");
        expect(writes).toBe(1);
        expect(observed).toMatchObject([expected]);
        expect(getActivePrincipalKey()).toBe(fail ? null : "v2:user:org:owner");
        expect(useAppStore.getState()).toMatchObject(expected);
        expect(secureTokenService.getAccessToken()).toBe("issued");
      } finally {
        unsubscribe();
      }
    },
  );
  it("detects a sibling replacement after signup could not persist the owner", async () => {
    let record: string | null = null;
    const read = vi
      .spyOn(localStorage, "getItem")
      .mockImplementation((key) => (key === STORAGE_KEYS.APP_STORE ? record : null));
    vi.mocked(localStorage.setItem).mockImplementation((key) => {
      if (key === STORAGE_KEYS.APP_STORE) throw new DOMException("quota", "QuotaExceededError");
    });
    try {
      expect(
        await commitSignupSession(
          { accessToken: "issued", user: owner },
          { getCurrentPrincipal: vi.fn() },
          getSignInGeneration(),
        ),
      ).toBe("committed");
      const { user, principalType } = useAppStore.getState();
      const active = { storeUser: user, storePrincipalType: principalType };
      expect(getActivePrincipalKey()).toBeNull();
      expect(detectPrincipalDivergence(active).diverged).toBe(false);
      expect(detectPrincipalDivergence({ ...active, storageChanged: true }).diverged).toBe(true);
      record = JSON.stringify({
        version: APP_STORAGE_VERSION,
        state: {
          isAuthenticated: true,
          principalType,
          user: null,
          pendingWorkspaceKey: "v2:user:org:owner",
          permissions: [],
          roles: [],
          restrictedFields: {},
        },
      });
      expect(detectPrincipalDivergence({ ...active, storageChanged: true }).diverged).toBe(false);
      const sibling = { id: "sibling", tenantId: "org", principalType: "user" };
      record = JSON.stringify({
        version: APP_STORAGE_VERSION,
        state: { isAuthenticated: true, user: sibling, principalType: "user" },
      });
      for (const storageChanged of [true, false]) {
        expect(detectPrincipalDivergence({ ...active, storageChanged })).toEqual({
          diverged: true,
          persistedKey: "v2:user:org:sibling",
        });
      }
      // A stale record left by the failed write cannot supply grants on reload.
      const hydrate = useAppStore.persist.getOptions().merge!;
      const pending = hydrate(
        {
          user: sibling,
          isAuthenticated: true,
          principalType: "user",
          permissions: ["users.view"],
        },
        useAppStore.getState(),
      );
      expect(pending).toMatchObject({ user: null, permissions: [] });
    } finally {
      read.mockRestore();
    }
  });

  it("returns to sign-in if the store rejected the owner before publication", async () => {
    const { setAuth } = useAppStore.getState();
    useAppStore.setState({
      setAuth: () => {
        throw new Error("invalid_session_principal");
      },
    });
    try {
      expect(
        await commitSignupSession(
          { accessToken: "issued", user: owner },
          { getCurrentPrincipal: vi.fn() },
          getSignInGeneration(),
        ),
      ).toBe("sign_in");
      expect(secureTokenService.getAccessToken()).toBeNull();
      expect(useAppStore.getState().user).toBeNull();
    } finally {
      useAppStore.setState({ setAuth });
    }
  });
  it("does not spread unrelated fields or apply fresh policy during a refresh", () => {
    const policy = {
      requireMfaEnrollment: true,
      tenantCode: "org",
      defaultRedirectPath: "/workspace",
      mustChangePassword: false,
      subscriptionStatus: null,
      gracePhase: null,
      editionName: null,
      permissions: ["forged"],
      isAuthenticated: false,
      user: null,
    };
    useAppStore.getState().setAuth(owner, ["users.view"], [], true, "user", policy);
    expect(useAppStore.getState()).toMatchObject({
      user: owner,
      isAuthenticated: true,
      permissions: ["users.view"],
      requireMfaEnrollment: true,
    });
    useAppStore
      .getState()
      .setAuth(owner, [], [], false, "user", { ...policy, requireMfaEnrollment: false });
    expect(useAppStore.getState().requireMfaEnrollment).toBe(true);
  });
  it("preserves a replacement login if a subscriber starts it during publication", async () => {
    const replacement = owner.update({ id: "replacement" });
    const unsubscribe = useAppStore.subscribe((state) => {
      if (state.user !== owner) return;
      resetSessionRefreshCoordinator();
      secureTokenService.setAccessToken("newer");
      state.setAuth(replacement, [], [], true, "user");
    });
    try {
      expect(
        await commitSignupSession(
          { accessToken: "issued", user: owner },
          { getCurrentPrincipal: vi.fn() },
          getSignInGeneration(),
        ),
      ).toBe("superseded");
      expect(useAppStore.getState().user).toBe(replacement);
      expect(secureTokenService.getAccessToken()).toBe("newer");
    } finally {
      unsubscribe();
    }
  });
  it("discards a profile that arrives after the session changes", async () => {
    const request = Promise.withResolvers<SessionPrincipal>();
    const pending = commitSignupSession(
      { accessToken: "issued", user: null },
      { getCurrentPrincipal: () => request.promise },
      getSignInGeneration(),
    );
    resetSessionRefreshCoordinator();
    secureTokenService.setAccessToken("newer");
    request.resolve(owner);
    expect(await pending).toBe("superseded");
    expect(secureTokenService.getAccessToken()).toBe("newer");
    expect(useAppStore.getState().user).toBeNull();
  });
});
