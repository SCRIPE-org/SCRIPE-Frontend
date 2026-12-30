import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { authBroadcast } from "@core/common/broadcast-auth";
import { forceLogout } from "../route-guard/session-exit";
import {
  getActivePrincipalKey,
  readPersistedAppPrincipalKey,
  setActivePrincipalKey,
  detectPrincipalDivergence,
  formatActivePrincipalKey,
  parseActivePrincipalKey,
} from "@core/common/active-principal";
import { useAppStore } from "@core/store/useAppStore";
import {
  buildPostAuthEntryUrl,
  extractEligibleDeepLink,
  isSafeRedirectTarget,
  getSafeRedirectPath,
} from "@modules/shared/auth/signin/src/presentation/utils/redirect-safety";

describe("redirect-safety hardening", () => {
  it("accepts clean relative in-app paths", () => {
    expect(isSafeRedirectTarget("/venue")).toBe(true);
    expect(isSafeRedirectTarget("/venue/calendar?view=week#today")).toBe(true);
    expect(getSafeRedirectPath("/crm/leads", "/overview")).toBe("/crm/leads");
  });

  it("rejects backslashes, percent-encoded backslashes, protocol-relative paths, and external origins", () => {
    expect(isSafeRedirectTarget("//evil.com")).toBe(false);
    expect(isSafeRedirectTarget("/\\evil.com")).toBe(false);
    expect(isSafeRedirectTarget("/%5cevil.com")).toBe(false);
    expect(isSafeRedirectTarget("/%5Cevil.com")).toBe(false);
    expect(isSafeRedirectTarget("/foo\\bar")).toBe(false);
    expect(isSafeRedirectTarget("https://evil.com/phish")).toBe(false);
    expect(isSafeRedirectTarget("javascript:alert(1)")).toBe(false);
    expect(getSafeRedirectPath("/%5cevil.com", "/overview")).toBe("/overview");
  });

  it("extractEligibleDeepLink & buildPostAuthEntryUrl enforce Tier 0 gates and wrap safe relative ?redirect= targets through '/'", () => {
    expect(extractEligibleDeepLink("/crm/leads?status=open")).toBe("/crm/leads?status=open");
    expect(extractEligibleDeepLink("/")).toBeNull();
    expect(extractEligibleDeepLink("/login")).toBeNull();
    expect(extractEligibleDeepLink("/change-password")).toBeNull();
    expect(extractEligibleDeepLink("/activate-workspace")).toBeNull();
    expect(extractEligibleDeepLink("/api/v1/users")).toBeNull();

    expect(
      buildPostAuthEntryUrl({
        mustChangePassword: true,
        subscriptionStatus: "PendingPayment",
        redirect: "/crm/leads",
      }),
    ).toBe("/change-password");
    expect(
      buildPostAuthEntryUrl({
        mustChangePassword: false,
        subscriptionStatus: "PendingPayment",
        redirect: "/crm/leads",
      }),
    ).toBe("/activate-workspace");
    expect(
      buildPostAuthEntryUrl({
        mustChangePassword: false,
        subscriptionStatus: "Active",
        redirect: "/crm/leads?tab=open",
      }),
    ).toBe(`/?redirect=${encodeURIComponent("/crm/leads?tab=open")}`);
    expect(
      buildPostAuthEntryUrl({
        mustChangePassword: false,
        subscriptionStatus: "Active",
        redirect: "https://evil.example/steal",
      }),
    ).toBe("/");
  });
});

describe("explicit account identity", () => {
  const identity = { principalId: "same-id", tenantId: "tenant" };

  it.each([null, undefined, "", "retired", "USER"])(
    "does not infer an operational principal for an untyped or invalid family (%s)",
    (principalType) => {
      expect(formatActivePrincipalKey({ ...identity, principalType })).toBeNull();
    },
  );

  it("keeps the two verified account families separate for identical identifiers", () => {
    const employee = { ...identity, principalType: "user" };
    const customer = { ...identity, principalType: "customer_account" };
    const a = formatActivePrincipalKey(employee);
    const b = formatActivePrincipalKey(customer);
    expect(a).not.toBe(b);
    expect(parseActivePrincipalKey(a)).toEqual(employee);
    expect(parseActivePrincipalKey(b)).toEqual(customer);
  });
});

describe("useAppStore session persistence", () => {
  beforeEach(() => {
    const storage = new Map<string, string>();
    vi.mocked(localStorage.getItem).mockImplementation((key) => storage.get(key) ?? null);
    vi.mocked(localStorage.setItem).mockImplementation((key, value) => {
      storage.set(key, value);
    });
    vi.mocked(localStorage.removeItem).mockImplementation((key) => {
      storage.delete(key);
    });
    useAppStore.getState().logout();
  });

  afterEach(() => {
    vi.mocked(localStorage.getItem).mockReset();
    vi.mocked(localStorage.setItem).mockReset();
    vi.mocked(localStorage.removeItem).mockReset();
  });

  it("does not persist defaultRedirectPath in app-storage partialize and ignores legacy persisted values", () => {
    useAppStore.getState().setDefaultRedirectPath("/stale-route");
    const partialize = useAppStore.persist.getOptions().partialize!;
    const persistedSlice = partialize(useAppStore.getState()) as unknown as Record<string, unknown>;
    expect(persistedSlice.defaultRedirectPath).toBeUndefined();
    expect("defaultRedirectPath" in persistedSlice).toBe(false);

    const merge = useAppStore.persist.getOptions().merge!;
    useAppStore.getState().logout();
    const merged = merge(
      { defaultRedirectPath: "/legacy-route", tenantCode: "AHLY" },
      useAppStore.getState(),
    );
    expect(merged.defaultRedirectPath).toBe("/");
    expect(merged.tenantCode).toBe("AHLY");
  });

  it.each(["user", "customer_account"] as const)(
    "binds a cold %s restore to the verified profile and rejects a different family",
    (principalType) => {
      useAppStore.getState().logout();
      const user = {
        id: "one",
        tenantId: "org",
        principalType,
        isOperationalUser: principalType === "user",
      };
      const store = useAppStore.getState();
      store.setAuth(user as never, [], []);
      expect(getActivePrincipalKey()).toBe(`v2:${principalType}:org:one`);
      const verified = useAppStore.getState();
      const other = principalType === "user" ? "customer_account" : "user";
      expect(() =>
        verified.setAuth(
          { ...user, principalType: other, isOperationalUser: other === "user" } as never,
          [],
          [],
        ),
      ).toThrow("invalid_session_principal");
      expect(getActivePrincipalKey()).toBe(`v2:${principalType}:org:one`);
      expect(useAppStore.getState()).toBe(verified);
      setActivePrincipalKey(`v2:${other}:org:one`);
      expect(
        detectPrincipalDivergence({ storePrincipalType: principalType, storeUser: user }).diverged,
      ).toBe(true);
      setActivePrincipalKey(null);
      useAppStore.getState().logout();
    },
  );

  const login = {
    sidebarOpen: false,
    density: "compact",
    isAuthenticated: true,
    principalType: "user",
    user: { id: "account-1", tenantId: "t-1" },
    permissions: ["users.view"],
    roles: [{ id: "role-1" }],
    restrictedFields: { Contact: ["salary"] },
    tenantCode: "T1",
    mustChangePassword: true,
    requireMfaEnrollment: true,
  };

  it.each([
    { name: "missing type", profile: { id: "one" } },
    { name: "empty ID", profile: { id: "", principalType: "user" } },
    {
      name: "contradictory type",
      profile: { id: "one", principalType: "user", isOperationalUser: false },
    },
    { name: "customer without tenant", profile: { id: "one", principalType: "customer_account" } },
  ])("rejects $name before committing a login", ({ profile }) => {
    const before = useAppStore.getState();
    vi.mocked(localStorage.setItem).mockClear();
    expect(() => before.setAuth(profile as never, [], [], true)).toThrow(
      "invalid_session_principal",
    );
    expect(useAppStore.getState()).toBe(before);
    expect(localStorage.setItem).not.toHaveBeenCalled();
  });

  it("does not give customer accounts operational grants or relabel them as staff", () => {
    const customer = {
      ...login.user,
      principalType: "customer_account",
      isOperationalUser: false,
      roles: [],
      permissions: [],
    } as const;
    const before = useAppStore.getState();
    expect(() => before.setAuth(customer as never, ["users.view"] as never, [], true)).toThrow(
      "invalid_session_principal",
    );
    expect(() => before.setAuth(customer as never, [], [], true, "user")).toThrow(
      "invalid_session_principal",
    );
    expect(useAppStore.getState()).toBe(before);
    before.setAuth(customer as never, [], [], true);
    expect(useAppStore.getState()).toMatchObject({
      principalType: "customer_account",
      roles: [],
      permissions: [],
      restrictedFields: {},
    });
    useAppStore.getState().logout();
  });

  it.each([undefined, null, "2", 0, 1, 3])(
    "restores only preferences when app-storage version is %s",
    async (version) => {
      localStorage.setItem("app-storage", JSON.stringify({ version, state: login }));
      expect(readPersistedAppPrincipalKey()).toBeNull();
      await useAppStore.persist.rehydrate();
      expect(useAppStore.getState()).toMatchObject({
        sidebarOpen: false,
        density: "compact",
        isAuthenticated: false,
        principalType: null,
        user: null,
        permissions: [],
        roles: [],
        restrictedFields: {},
        tenantCode: null,
        mustChangePassword: false,
        requireMfaEnrollment: false,
      });
      expect(readPersistedAppPrincipalKey()).toBeNull();
    },
  );

  it.each([
    { principalType: undefined },
    { principalType: "unknown" },
    { user: { id: "account-1", tenantId: "t-1", isOperationalUser: false } },
    {
      principalType: "customer_account",
      user: { id: "account-1", tenantId: "t-1", isSuperUser: true },
    },
    { isAuthenticated: "false" },
    { isAuthenticated: false },
    { user: { id: " " } },
    { principalType: "customer_account", user: { id: "account-1", tenantId: null } },
  ])("rejects ambiguous v2 login hints during rehydration (%o)", async (fields) => {
    useAppStore.setState({
      isAuthenticated: true,
      principalType: "user",
      mustChangePassword: true,
    });
    localStorage.setItem(
      "app-storage",
      JSON.stringify({ version: 2, state: { ...login, ...fields } }),
    );
    const persistedKey = readPersistedAppPrincipalKey();
    await useAppStore.persist.rehydrate();
    expect(useAppStore.getState()).toMatchObject({
      isAuthenticated: false,
      principalType: null,
      user: null,
      permissions: [],
      roles: [],
      restrictedFields: {},
    });
    expect(persistedKey).toBeNull();
    expect(readPersistedAppPrincipalKey()).toBeNull();
  });

  it("distinguishes focus after local cleanup from a sibling storage notification", () => {
    setActivePrincipalKey("v2:user:t-1:account-1");
    localStorage.removeItem("app-storage");
    const pending = { storePrincipalType: "user", storeUser: null };
    expect(detectPrincipalDivergence(pending).diverged).toBe(false);
    expect(detectPrincipalDivergence({ ...pending, storageChanged: true }).diverged).toBe(true);
    expect(detectPrincipalDivergence({ ...pending, storeUser: login.user }).diverged).toBe(true);
  });

  it.each([true, false])(
    "preserves another login through forced exit (write denied %s)",
    (deny) => {
      const user = { ...login.user, principalType: "user", username: "old" };
      useAppStore.getState().setAuth(user as never, [], [], true);
      const replacement = JSON.stringify({
        version: 2,
        state: {
          ...login,
          user: { ...login.user, id: "another" },
        },
      });
      localStorage.setItem("app-storage", replacement);
      const write = vi.mocked(localStorage.setItem);
      const normal = write.getMockImplementation()!;
      if (deny)
        write.mockImplementation((k, v) => {
          if (k === "app-storage") throw new Error("read only");
          normal(k, v);
        });
      try {
        forceLogout();
        expect(useAppStore.getState().user).toBeNull();
        expect(localStorage.getItem("app-storage")).toBe(replacement);
      } finally {
        write.mockImplementation(normal);
      }
    },
  );

  it.each(["LOGOUT", "IMPERSONATION_START"])(
    "keeps a newer sibling login on %s while clearing this tab",
    (type) => {
      useAppStore
        .getState()
        .setAuth({ ...login.user, principalType: "user", username: "old" } as never, [], [], true);
      const raw = JSON.stringify({
        version: 2,
        state: { ...login, user: { ...login.user, id: "new" } },
      });
      localStorage.setItem("app-storage", raw);
      try {
        (authBroadcast as unknown as { handleMessage: (evt: unknown) => void }).handleMessage({
          type,
        });
        expect(useAppStore.getState().user).toBeNull();
        expect(localStorage.getItem("app-storage")).toBe(raw);
      } finally {
        sessionStorage.clear();
      }
    },
  );

  it("preserves a newer verification for the same principal during stale logout", () => {
    useAppStore
      .getState()
      .setAuth({ ...login.user, principalType: "user", username: "old" } as never, [], [], true);
    const newer = JSON.parse(localStorage.getItem("app-storage")!);
    newer.state.verificationId = "sibling-login";
    const raw = JSON.stringify(newer);
    localStorage.setItem("app-storage", raw);
    forceLogout();
    expect(useAppStore.getState().isAuthenticated).toBe(false);
    expect(localStorage.getItem("app-storage")).toBe(raw);
  });

  it("signs out an owned pending session even after clearing the active tab key", () => {
    useAppStore
      .getState()
      .setAuth({ ...login.user, principalType: "user", username: "old" } as never, [], [], true);
    useAppStore.getState().invalidateWorkspacePrincipal();
    expect(JSON.parse(localStorage.getItem("app-storage")!).state.pendingWorkspaceKey).toBe(
      "v2:user:t-1:account-1",
    );
    forceLogout();
    expect(localStorage.getItem("app-storage")).toBeNull();
  });

  it.each(["unreadable", "newer"])(
    "withholds rejected grants when the pending write is skipped (%s)",
    async (mode) => {
      const user = { ...login.user, principalType: "user", username: "old" };
      useAppStore.getState().setAuth(user as never, ["users.view"] as never, [], true);
      const read = vi.mocked(localStorage.getItem);
      const normal = read.getMockImplementation()!;
      const raw = JSON.parse(localStorage.getItem("app-storage")!);
      if (mode === "newer") {
        raw.state.verificationId = "sibling";
        localStorage.setItem("app-storage", JSON.stringify(raw));
      } else {
        read.mockImplementation((k) => {
          if (k === "app-storage") throw new Error("read denied");
          return normal(k);
        });
      }
      try {
        useAppStore.getState().invalidateWorkspacePrincipal();
        read.mockImplementation(normal);
        await useAppStore.persist.rehydrate();
        expect(JSON.parse(localStorage.getItem("app-storage")!)).toEqual(raw);
        expect(useAppStore.getState()).toMatchObject({
          isAuthenticated: mode === "newer",
          user: null,
          permissions: [],
          roles: [],
          restrictedFields: {},
        });
      } finally {
        read.mockImplementation(normal);
        useAppStore.getState().setAuth(user as never, [], [], true);
      }
    },
  );

  it("permits verification of a new login for a previously rejected identity", async () => {
    const verified = { ...login.user, principalType: "user", username: "verified" };
    useAppStore.getState().setAuth(verified as never, [], [], true);
    const original = localStorage.getItem("app-storage")!;
    const write = vi.mocked(localStorage.setItem);
    const remove = vi.mocked(localStorage.removeItem);
    const normalWrite = write.getMockImplementation()!;
    const normalRemove = remove.getMockImplementation()!;
    write.mockImplementation((k, v) => {
      if (k === "app-storage") throw new Error("denied");
      normalWrite(k, v);
    });
    remove.mockImplementation((k) => {
      if (k === "app-storage") throw new Error("denied");
      normalRemove(k);
    });
    try {
      useAppStore.getState().invalidateWorkspacePrincipal();
      await useAppStore.persist.rehydrate();
      expect(useAppStore.getState().user).toBeNull();
      expect(useAppStore.getState().isAuthenticated).toBe(false);
    } finally {
      write.mockImplementation(normalWrite);
      remove.mockImplementation(normalRemove);
    }
    const sibling = JSON.parse(original);
    sibling.state.verificationId = "new-session";
    localStorage.setItem("app-storage", JSON.stringify(sibling));
    await useAppStore.persist.rehydrate();
    expect(useAppStore.getState().isAuthenticated).toBe(true);
    expect(useAppStore.getState().user).toBeNull();
    expect(useAppStore.getState().permissions).toEqual([]);
    useAppStore.getState().setAuth(verified as never, [], [], true);
    expect(JSON.parse(localStorage.getItem("app-storage")!).state.verificationId).not.toBe(
      JSON.parse(original).state.verificationId,
    );
  });

  it.each([null, "v2:user:t-1:other", "v2:customer_account:t-1:account-1"])(
    "withholds cached identity and permissions until verification for tab key %s",
    async (key) => {
      const raw = JSON.stringify({ version: 2, state: login });
      localStorage.setItem("app-storage", raw);
      setActivePrincipalKey(key);
      await useAppStore.persist.rehydrate();
      expect(useAppStore.getState()).toMatchObject({
        isAuthenticated: true,
        principalType: "user",
        user: null,
        permissions: [],
        roles: [],
        restrictedFields: {},
        tenantCode: null,
        mustChangePassword: true,
        requireMfaEnrollment: true,
      });
      expect(localStorage.getItem("app-storage")).toBe(raw);
    },
  );

  it.each(["customer_account", "user"])(
    "restores v2 %s login hints and mandatory locks without changing family",
    async (principalType) => {
      const state = { ...login, principalType };
      localStorage.setItem("app-storage", JSON.stringify({ version: 2, state }));
      const expectedKey = "v2:" + principalType + ":t-1:account-1";
      setActivePrincipalKey(expectedKey);
      expect(readPersistedAppPrincipalKey()).toBe(expectedKey);
      await useAppStore.persist.rehydrate();
      expect(useAppStore.getState()).toMatchObject(
        principalType === "user"
          ? state
          : { ...state, permissions: [], roles: [], restrictedFields: {} },
      );
      expect(readPersistedAppPrincipalKey()).toBe(expectedKey);
    },
  );
});

describe("useAppStore.setAuth empty array preservation", () => {
  beforeEach(() => {
    useAppStore.getState().logout();
  });

  it("replaces previous permissions and restrictedFields with explicit empty values instead of inheriting stale state", () => {
    const initialUser = {
      principalType: "user",
      id: "u-1",
      username: "user",
      roles: [{ id: "r-1", roleCode: "USER", roleName: "User" }],
      permissions: ["tenants.delete", "roles.manage"],
      restrictedFields: { Contact: ["salary"] },
    } as any;

    useAppStore
      .getState()
      .setAuth(initialUser, ["tenants.delete", "roles.manage"] as any, [], true);
    expect(useAppStore.getState().permissions).toEqual(["tenants.delete", "roles.manage"]);
    expect(useAppStore.getState().restrictedFields).toEqual({ Contact: ["salary"] });

    const updatedUser = {
      principalType: "user",
      id: "u-1",
      username: "user",
      roles: [],
      permissions: [],
    } as any;

    useAppStore.getState().setAuth(updatedUser, [], [], false);
    expect(useAppStore.getState().permissions).toEqual([]);
    expect(useAppStore.getState().roles).toEqual([]);
    expect(useAppStore.getState().restrictedFields).toEqual({});
  });
});

describe("redirect-safety identity microservice origin & auth-state hint cookie Security", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("permits allow-listed OIDC/SAML resume paths on VITE_IDENTITY_API_URL origin while rejecting untrusted origins", () => {
    vi.stubEnv("VITE_API_URL", "https://api.example.com/api");
    vi.stubEnv("VITE_IDENTITY_API_URL", "https://id.example.com/identity");

    expect(isSafeRedirectTarget("https://id.example.com/connect/authorize?client_id=web")).toBe(
      true,
    );
    expect(isSafeRedirectTarget("https://api.example.com/api/v1/auth/saml/sso?RelayState=x")).toBe(
      true,
    );
    expect(isSafeRedirectTarget("https://id.example.com/arbitrary-open-redirect")).toBe(false);
    expect(isSafeRedirectTarget("https://evil.example.com/connect/authorize")).toBe(false);
  });

  it("writes scr_auth_state hint cookie with Secure attribute when running over HTTPS", () => {
    const cookieWrites: string[] = [];
    const cookieDesc = Object.getOwnPropertyDescriptor(Document.prototype, "cookie")!;
    vi.spyOn(document, "cookie", "set").mockImplementation((val: string) => {
      cookieWrites.push(val);
    });
    const originalProtocol = window.location.protocol;
    Object.defineProperty(window, "location", {
      configurable: true,
      value: { ...window.location, protocol: "https:" },
    });

    try {
      useAppStore.getState().beginSessionTransition();
      useAppStore.getState().logout();
    } finally {
      Object.defineProperty(window, "location", {
        configurable: true,
        value: { ...window.location, protocol: originalProtocol },
      });
      if (cookieDesc.set) {
        Object.defineProperty(document, "cookie", cookieDesc);
      }
    }

    expect(
      cookieWrites.some((c) => c.includes("scr_auth_state=true") && c.includes("; Secure")),
    ).toBe(true);
    expect(cookieWrites.some((c) => c.includes("max-age=0") && c.includes("; Secure"))).toBe(true);
  });

  it("orders buildPostAuthEntryUrl walls as mcp -> mfa_enroll -> PendingPayment -> redirect and clears requireMfaEnrollment on logout", () => {
    expect(
      buildPostAuthEntryUrl({
        mustChangePassword: true,
        requireMfaEnrollment: true,
        subscriptionStatus: "PendingPayment",
        redirect: "/crm",
      }),
    ).toBe("/change-password");

    expect(
      buildPostAuthEntryUrl({
        mustChangePassword: false,
        requireMfaEnrollment: true,
        subscriptionStatus: "PendingPayment",
        redirect: "/crm",
      }),
    ).toBe("/account/security?mfa_enroll=true");

    expect(
      buildPostAuthEntryUrl({
        mustChangePassword: false,
        requireMfaEnrollment: false,
        subscriptionStatus: "PendingPayment",
        redirect: "/crm",
      }),
    ).toBe("/activate-workspace");

    expect(
      buildPostAuthEntryUrl({
        mustChangePassword: false,
        requireMfaEnrollment: false,
        subscriptionStatus: "Active",
        redirect: "/crm?view=board",
      }),
    ).toBe("/?redirect=%2Fcrm%3Fview%3Dboard");

    useAppStore.getState().setRequireMfaEnrollment(true);
    expect(useAppStore.getState().requireMfaEnrollment).toBe(true);
    useAppStore.getState().beginSessionTransition();
    expect(useAppStore.getState().requireMfaEnrollment).toBe(false);

    useAppStore.getState().setRequireMfaEnrollment(true);
    useAppStore.getState().logout();
    expect(useAppStore.getState().requireMfaEnrollment).toBe(false);
  });
});
