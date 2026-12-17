import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  ContextScopeStaleError,
  UNRESOLVED_SCOPE_SEGMENT,
  advanceContextCacheEpoch,
  computePermissionFingerprint,
  formatEffectiveScopeKey,
  getContextCacheEpoch,
  keepPreviousDataWithinScope,
  resolveEffectiveQueryScope,
  runWithContextEpochFence,
  useEffectiveQueryScope,
  useModuleQueryScope,
} from "@core/cache";
import { qk } from "@core/common/query-keys";
import { STORAGE_KEYS } from "@core/config/storage-keys";
import { useActiveTenantScopeKey } from "@core/hooks/use-active-tenant-scope";
import { useAppStore } from "@core/store/useAppStore";
import { User } from "@modules/auth/core/domain/entities/User";

const mockTenantCtx = {
  hasContext: true,
  currentTenantId: null as string | null,
  isLoading: false,
  isPlatform: false,
  realContractOnly: false,
};

vi.mock("@core/providers/tenant-context-provider", () => ({
  useCurrentTenantId: () => mockTenantCtx.currentTenantId,
  useOptionalTenantContext: () => {
    if (!mockTenantCtx.hasContext) return null;
    const base = {
      currentTenant: mockTenantCtx.currentTenantId
        ? { id: mockTenantCtx.currentTenantId, name: "Tenant" }
        : null,
      isInTenantWorld: Boolean(mockTenantCtx.currentTenantId),
      breadcrumbs: [],
      enterTenantWorld: vi.fn(),
      exitTenantWorld: vi.fn(),
      navigateToBreadcrumb: vi.fn(),
      canEnterTenantWorld: true,
    };
    return mockTenantCtx.realContractOnly
      ? base
      : {
          ...base,
          isLoading: mockTenantCtx.isLoading,
          isPlatform: mockTenantCtx.isPlatform,
          contextType: mockTenantCtx.isPlatform ? "platform" : null,
        };
  },
}));

function buildUser(overrides: Partial<ConstructorParameters<typeof User>[0]> = {}): User {
  return new User({
    id: "u-1",
    username: "alice",
    firstName: "Alice",
    lastName: "Admin",
    phoneNumber: "+1000000000",
    adminTypeName: "Admin",
    email: "alice@scripe.test",
    tenantId: "tenant-alpha",
    ...overrides,
  });
}

describe("UX-DEC-04 5-plane effective query scope & collision isolation", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    Object.assign(mockTenantCtx, {
      hasContext: true,
      currentTenantId: "tenant-alpha",
      isLoading: false,
      isPlatform: false,
      realContractOnly: false,
    });
    useAppStore.setState({
      user: buildUser(),
      isAuthenticated: true,
      isAuthTransitioning: false,
      _hasHydrated: true,
      permissions: ["CRM.Deals.Read", "CRM.Deals.Export"],
      roles: [
        {
          roleId: "r-admin",
          roleName: "Tenant Admin",
          roleCode: "TENANT_ADMIN",
          inheritedPermissions: [],
        },
      ],
      restrictedFields: {},
    });
  });

  it("blocks unresolved, loading, or transitioning authenticated sessions without host/platform fallback", () => {
    mockTenantCtx.currentTenantId = null;
    mockTenantCtx.isPlatform = false;
    useAppStore.setState({ user: buildUser({ tenantId: null }), _hasHydrated: false });

    const unhydrated = resolveEffectiveQueryScope({
      activeTenantId: null,
      isTenantContextLoading: false,
      isPlatformContext: false,
      hasTenantContextProvider: true,
      isAuthenticated: true,
      hasHydrated: false,
      isAuthTransitioning: false,
      actorId: "alice",
      permissionFingerprint: "0",
    });
    expect([unhydrated.isReady, unhydrated.tenantSegment]).toEqual([
      false,
      UNRESOLVED_SCOPE_SEGMENT,
    ]);
    expect(unhydrated.scopeKey).toContain(UNRESOLVED_SCOPE_SEGMENT);
    expect(unhydrated.scopeKey).not.toContain("host");
    expect(unhydrated.scopeKey).not.toContain("platform");

    const { result } = renderHook(() => useModuleQueryScope());
    expect(result.current.isScopeReady).toBe(false);
    expect(result.current.tenantScope).toBe(UNRESOLVED_SCOPE_SEGMENT);

    useAppStore.setState({ _hasHydrated: true, isAuthTransitioning: true });
    mockTenantCtx.currentTenantId = "tenant-alpha";
    const { result: transitioning } = renderHook(() => useModuleQueryScope());
    expect(transitioning.current.isScopeReady).toBe(false);
    expect(transitioning.current.tenantScope).toBe(UNRESOLVED_SCOPE_SEGMENT);
  });

  it("produces distinct scopeKey values across all 5 security planes", () => {
    const { result, rerender } = renderHook(
      ({ orgScope }: { orgScope?: string | null }) => useEffectiveQueryScope({ orgScope }),
      { initialProps: { orgScope: "branch-north" as string | null } },
    );

    const baselineKey = result.current.scopeKey;
    expect(result.current.isReady).toBe(true);
    expect(baselineKey).toContain("t:tenant-alpha");
    expect(baselineKey).toContain("a:alice");
    expect(baselineKey).toContain("o:branch-north");
    expect(baselineKey).toContain("i:0");

    // Plane 1: Tenant switch
    act(() => {
      mockTenantCtx.currentTenantId = "tenant-beta";
    });
    rerender({ orgScope: "branch-north" });
    const tenantBKey = result.current.scopeKey;
    expect(tenantBKey).not.toBe(baselineKey);
    expect(tenantBKey).toContain("t:tenant-beta");

    // Plane 2: Actor switch within same tenant
    act(() => {
      mockTenantCtx.currentTenantId = "tenant-alpha";
      useAppStore.setState({
        user: buildUser({ id: "u-2", username: "bob", email: "bob@scripe.test" }),
      });
    });
    rerender({ orgScope: "branch-north" });
    const actorBKey = result.current.scopeKey;
    expect(actorBKey).not.toBe(baselineKey);
    expect(actorBKey).toContain("a:bob");

    // Plane 3: Org/branch change within same tenant & actor
    act(() => {
      useAppStore.setState({ user: buildUser() });
    });
    rerender({ orgScope: "branch-south" });
    const orgBKey = result.current.scopeKey;
    expect(orgBKey).not.toBe(baselineKey);
    expect(orgBKey).toContain("o:branch-south");

    // Plane 4: Permission downgrade & FLS restriction
    act(() => {
      useAppStore.setState({
        permissions: ["CRM.Deals.Read"],
        restrictedFields: { Lead: ["phone", "email"] },
      });
    });
    rerender({ orgScope: "branch-north" });
    const downgradedKey = result.current.scopeKey;
    expect(downgradedKey).not.toBe(baselineKey);

    // Plane 5: Impersonation start
    act(() => {
      useAppStore.setState({
        permissions: ["CRM.Deals.Read", "CRM.Deals.Export"],
        restrictedFields: {},
      });
      window.sessionStorage.setItem(STORAGE_KEYS.IMPERSONATING, "true");
    });
    rerender({ orgScope: "branch-north" });
    const impersonatingKey = result.current.scopeKey;
    expect(impersonatingKey).not.toBe(baselineKey);
    expect(impersonatingKey).toContain("i:1");

    // Explicit verified platform mode differs from tenant scopes and never emits "__unresolved__"
    const platformKey = formatEffectiveScopeKey({
      tenantScope: "platform",
      actorId: "alice",
      orgScope: null,
      permissionFingerprint: computePermissionFingerprint(["System.Read"], ["SuperAdmin"], {}),
      isImpersonating: false,
    });
    expect(platformKey).toContain("t:platform");
    expect(platformKey).not.toBe(baselineKey);
  });

  it("prevents cross-scope placeholder bleed and fences stale late-resolving fetches", async () => {
    const alphaScope = "t:tenant-alpha|a:alice|o:-|p:1|i:0";
    const alphaPreviousQuery = {
      queryKey: ["crm", "leads", "__tenant", "tenant-alpha", "__scope", alphaScope, { page: 1 }],
    } as never;
    expect(
      keepPreviousDataWithinScope<{ items: string[] }>(alphaScope)(
        { items: ["a1"] },
        alphaPreviousQuery,
      ),
    ).toEqual({ items: ["a1"] });
    expect(
      keepPreviousDataWithinScope<{ items: string[] }>("t:tenant-beta|a:alice|o:-|p:1|i:0")(
        { items: ["a1"] },
        alphaPreviousQuery,
      ),
    ).toBeUndefined();
    expect(
      keepPreviousDataWithinScope<{ items: string[] }>(UNRESOLVED_SCOPE_SEGMENT)(
        { items: ["a1"] },
        alphaPreviousQuery,
      ),
    ).toBeUndefined();

    const slowFetch = runWithContextEpochFence(
      getContextCacheEpoch(),
      () =>
        new Promise<{ items: string[] }>((resolve) =>
          setTimeout(() => resolve({ items: ["stale-tenant-a-row"] }), 60),
        ),
      new AbortController().signal,
    );
    setTimeout(() => advanceContextCacheEpoch(), 10);
    await expect(slowFetch).rejects.toBeInstanceOf(ContextScopeStaleError);

    const abortedController = new AbortController();
    abortedController.abort();
    await expect(
      runWithContextEpochFence(
        getContextCacheEpoch(),
        async () => "should-not-commit",
        abortedController.signal,
      ),
    ).rejects.toBeInstanceOf(ContextScopeStaleError);
  });

  it("splits 5-way qk.crm.pipelines and 4-way qk.crm.accounts keys to prevent cache poisoning", () => {
    const scope = "t:t1|a:u1|o:-|p:abc|i:0";
    const pipelineVariants = [
      qk.crm.pipelines(scope, "all"),
      qk.crm.pipelines(scope, "lead"),
      qk.crm.pipelines(scope, "deal"),
      qk.crm.pipelines(scope, "settings"),
      qk.crm.pipelines(scope, "studio"),
      qk.crm.pipelineDetail(scope, "pipe-1"),
    ];
    expect(new Set(pipelineVariants.map((k) => JSON.stringify(k))).size).toBe(6);

    const accountKeys = [
      qk.crm.accounts(scope, { page: 1 }),
      qk.crm.accountLookup(scope, "contacts", { pageSize: 200 }),
      qk.crm.accountLookup(scope, "contact-detail", { pageSize: 200 }),
      qk.crm.accountLookup(scope, "activities-desk", { pageSize: 200 }),
      qk.crm.accountDetail(scope, "acc-1"),
    ];
    expect(new Set(accountKeys.map((k) => JSON.stringify(k))).size).toBe(5);
    for (const key of accountKeys) expect(key.slice(0, 3)).toEqual(qk.crm.accounts(scope));

    // Family-wide no-arg helpers match both list & detail keys; *List helpers match only list keys
    const families = [
      {
        family: qk.crm.leads(scope),
        listOnly: qk.crm.leadsList(scope),
        listKey: qk.crm.leads(scope, { page: 1 }),
        detailKey: qk.crm.leadDetail(scope, "lead-1"),
      },
      {
        family: qk.crm.opportunities(scope),
        listOnly: qk.crm.opportunitiesList(scope),
        listKey: qk.crm.opportunities(scope, { page: 1 }),
        detailKey: qk.crm.opportunityDetail(scope, "opp-1"),
      },
      {
        family: qk.crm.contacts(scope),
        listOnly: qk.crm.contactsList(scope),
        listKey: qk.crm.contacts(scope, { page: 1 }),
        detailKey: qk.crm.contactDetail(scope, "contact-1"),
      },
      {
        family: qk.crm.accounts(scope),
        listOnly: qk.crm.accountsList(scope),
        listKey: qk.crm.accounts(scope, { page: 1 }),
        detailKey: qk.crm.accountDetail(scope, "acc-1"),
      },
    ];
    for (const { family, listOnly, listKey, detailKey } of families) {
      expect(listKey.slice(0, family.length)).toEqual(family);
      expect(detailKey.slice(0, family.length)).toEqual(family);
      expect(listKey.slice(0, listOnly.length)).toEqual(listOnly);
      expect(detailKey.slice(0, listOnly.length)).not.toEqual(listOnly);
    }
  });

  it("resolves t:platform scope under real TenantContextType without fake isPlatform/contextType/isLoading fields", () => {
    mockTenantCtx.realContractOnly = true;
    mockTenantCtx.currentTenantId = null;
    useAppStore.setState({
      user: buildUser({ tenantId: null }),
      isAuthenticated: true,
      _hasHydrated: true,
    });

    const { result, rerender } = renderHook(() => useEffectiveQueryScope());
    expect([result.current.isReady, result.current.tenantSegment]).toEqual([true, "platform"]);
    expect(result.current.scopeKey).toContain("t:platform|a:alice");
    expect(renderHook(() => useActiveTenantScopeKey()).result.current).toBe("platform");

    act(() => useAppStore.setState({ _hasHydrated: false }));
    rerender();
    expect(result.current.isReady).toBe(false);
    expect(result.current.scopeKey).toContain(UNRESOLVED_SCOPE_SEGMENT);
  });
});
