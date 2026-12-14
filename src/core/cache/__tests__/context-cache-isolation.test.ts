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
import { useAppStore } from "@core/store/useAppStore";
import { User } from "@modules/auth/core/domain/entities/User";

const mockTenantContextState = {
  hasContext: true,
  currentTenantId: null as string | null,
  isLoading: false,
  isPlatform: false,
};

vi.mock("@core/providers/tenant-context-provider", () => ({
  useCurrentTenantId: () => mockTenantContextState.currentTenantId,
  useOptionalTenantContext: () =>
    mockTenantContextState.hasContext
      ? {
          currentTenant: mockTenantContextState.currentTenantId
            ? { id: mockTenantContextState.currentTenantId, name: "Tenant" }
            : null,
          isInTenantWorld: Boolean(mockTenantContextState.currentTenantId),
          breadcrumbs: [],
          isLoading: mockTenantContextState.isLoading,
          isPlatform: mockTenantContextState.isPlatform,
          contextType: mockTenantContextState.isPlatform ? "platform" : null,
          enterTenantWorld: vi.fn(),
          exitTenantWorld: vi.fn(),
          navigateToBreadcrumb: vi.fn(),
          canEnterTenantWorld: true,
          canSwitchMembership: true,
          canSwitchContext: true,
        }
      : null,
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
    mockTenantContextState.hasContext = true;
    mockTenantContextState.currentTenantId = "tenant-alpha";
    mockTenantContextState.isLoading = false;
    mockTenantContextState.isPlatform = false;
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
    mockTenantContextState.currentTenantId = null;
    mockTenantContextState.isPlatform = false;
    useAppStore.setState({
      user: buildUser({ tenantId: null }),
      _hasHydrated: false,
    });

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

    expect(unhydrated.isReady).toBe(false);
    expect(unhydrated.tenantSegment).toBe(UNRESOLVED_SCOPE_SEGMENT);
    expect(unhydrated.scopeKey).toContain(UNRESOLVED_SCOPE_SEGMENT);
    expect(unhydrated.scopeKey).not.toContain("host");
    expect(unhydrated.scopeKey).not.toContain("platform");

    const { result } = renderHook(() => useModuleQueryScope());
    expect(result.current.isScopeReady).toBe(false);
    expect(result.current.tenantScope).toBe(UNRESOLVED_SCOPE_SEGMENT);

    useAppStore.setState({ _hasHydrated: true, isAuthTransitioning: true });
    mockTenantContextState.currentTenantId = "tenant-alpha";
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
      mockTenantContextState.currentTenantId = "tenant-beta";
    });
    rerender({ orgScope: "branch-north" });
    const tenantBKey = result.current.scopeKey;
    expect(tenantBKey).not.toBe(baselineKey);
    expect(tenantBKey).toContain("t:tenant-beta");

    // Plane 2: Actor switch within same tenant
    act(() => {
      mockTenantContextState.currentTenantId = "tenant-alpha";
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

    const keepSameScope = keepPreviousDataWithinScope<{ items: string[] }>(alphaScope);
    expect(keepSameScope({ items: ["a1"] }, alphaPreviousQuery)).toEqual({ items: ["a1"] });

    const blockSwitch = keepPreviousDataWithinScope<{ items: string[] }>(
      "t:tenant-beta|a:alice|o:-|p:1|i:0",
    );
    expect(blockSwitch({ items: ["a1"] }, alphaPreviousQuery)).toBeUndefined();

    const blockUnresolved = keepPreviousDataWithinScope<{ items: string[] }>(
      UNRESOLVED_SCOPE_SEGMENT,
    );
    expect(blockUnresolved({ items: ["a1"] }, alphaPreviousQuery)).toBeUndefined();

    const initialEpoch = getContextCacheEpoch();
    const controller = new AbortController();

    const slowFetch = runWithContextEpochFence(
      initialEpoch,
      () =>
        new Promise<{ items: string[] }>((resolve) => {
          setTimeout(() => resolve({ items: ["stale-tenant-a-row"] }), 60);
        }),
      controller.signal,
    );

    setTimeout(() => {
      advanceContextCacheEpoch();
    }, 10);

    await expect(slowFetch).rejects.toBeInstanceOf(ContextScopeStaleError);

    // Pre-aborted AbortSignal also fails fenced regardless of epoch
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
    const serializedPipelines = new Set(pipelineVariants.map((k) => JSON.stringify(k)));
    expect(serializedPipelines.size).toBe(6);

    const accountKeys = [
      qk.crm.accounts(scope, { page: 1 }),
      qk.crm.accountLookup(scope, "contacts", { pageSize: 200 }),
      qk.crm.accountLookup(scope, "contact-detail", { pageSize: 200 }),
      qk.crm.accountLookup(scope, "activities-desk", { pageSize: 200 }),
      qk.crm.accountDetail(scope, "acc-1"),
    ];
    const serializedAccounts = new Set(accountKeys.map((k) => JSON.stringify(k)));
    expect(serializedAccounts.size).toBe(5);
    for (const key of accountKeys) {
      expect(key.slice(0, 3)).toEqual(qk.crm.accounts(scope));
    }
  });
});
