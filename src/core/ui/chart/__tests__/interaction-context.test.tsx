import React from "react";
import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  ChartInteractionProvider,
  createScopeKey,
  resolveLinkedGroupPropagation,
  useChartInteraction,
  validateDrilldownTarget,
} from "../interaction-context";

describe("validateDrilldownTarget (open-redirect & permission gate)", () => {
  const allowed = ["/analytics", "/venue/bookings"];

  it("permits internal TanStack Router routes matching allowlist and required permission", () => {
    expect(
      validateDrilldownTarget("/analytics/overview?range=7d", allowed, {
        requiredPermission: "analytics.view",
        hasPermission: (p) => p === "analytics.view",
      }),
    ).toEqual({ allowed: true, sanitizedRoute: "/analytics/overview?range=7d" });
  });

  it("rejects external, protocol-relative, encoded-bypass, traversal, disallowed, and unauthorized targets", () => {
    const unsafe = [
      "https://evil.example/analytics",
      "http://evil.example/analytics",
      "//evil.example/analytics",
      ["java", "script:alert(1)"].join(""),
      "data:text/html,<script>alert(1)</script>",
      "/\\evil.example",
      "/analytics/%2e%2e/admin",
      "/%2f%2fevil.example",
      "/analytics\r\nSet-Cookie: evil=1",
    ];
    for (const target of unsafe) {
      const res = validateDrilldownTarget(target, allowed);
      expect(res.allowed).toBe(false);
    }

    expect(validateDrilldownTarget("/settings/security", allowed)).toEqual({
      allowed: false,
      reason: "disallowed_prefix",
    });

    expect(
      validateDrilldownTarget("/analytics/overview", allowed, {
        requiredPermission: "analytics.view",
        hasPermission: () => false,
      }),
    ).toEqual({ allowed: false, reason: "unauthorized" });
  });
});

describe("resolveLinkedGroupPropagation (loop & cross-tenant guards)", () => {
  const groups = {
    overview: { groupId: "overview", allowedDimensionKeys: ["facilityId", "date"], maxHops: 1 },
  };

  it("rejects cross-tenant stale links, unknown groups, disallowed dimensions, and stale revisions", () => {
    expect(
      resolveLinkedGroupPropagation({
        event: {
          groupId: "overview",
          originWidgetId: "w1",
          scopeKey: "tenant-B::*::u1",
          dimensionKey: "facilityId",
          value: "f1",
          revision: 1,
        },
        activeScopeKey: "tenant-A::*::u1",
        groups,
        latestRevisionByGroup: {},
      }),
    ).toEqual({ accepted: false, reason: "scope_mismatch" });

    expect(
      resolveLinkedGroupPropagation({
        event: {
          groupId: "missing",
          originWidgetId: "w1",
          scopeKey: "tenant-A::*::u1",
          dimensionKey: "facilityId",
          value: "f1",
          revision: 1,
        },
        activeScopeKey: "tenant-A::*::u1",
        groups,
        latestRevisionByGroup: {},
      }),
    ).toEqual({ accepted: false, reason: "unknown_group" });

    expect(
      resolveLinkedGroupPropagation({
        event: {
          groupId: "overview",
          originWidgetId: "w1",
          scopeKey: "tenant-A::*::u1",
          dimensionKey: "tenantId",
          value: "tenant-B",
          revision: 1,
        },
        activeScopeKey: "tenant-A::*::u1",
        groups,
        latestRevisionByGroup: {},
      }),
    ).toEqual({ accepted: false, reason: "disallowed_dimension" });

    expect(
      resolveLinkedGroupPropagation({
        event: {
          groupId: "overview",
          originWidgetId: "w1",
          scopeKey: "tenant-A::*::u1",
          dimensionKey: "facilityId",
          value: "f1",
          revision: 2,
        },
        activeScopeKey: "tenant-A::*::u1",
        groups,
        latestRevisionByGroup: { overview: 2 },
      }),
    ).toEqual({ accepted: false, reason: "stale_revision" });
  });

  it("terminates A -> B -> A ping-pong loops in exactly 1 hop", () => {
    const hop1 = resolveLinkedGroupPropagation({
      event: {
        groupId: "overview",
        originWidgetId: "widget-a",
        scopeKey: "tenant-A::*::u1",
        dimensionKey: "facilityId",
        value: "court-1",
        revision: 1,
      },
      activeScopeKey: "tenant-A::*::u1",
      groups,
      latestRevisionByGroup: {},
    });
    expect(hop1.accepted).toBe(true);
    if (!hop1.accepted) return;

    const hop2 = resolveLinkedGroupPropagation({
      event: {
        ...hop1.nextEvent,
        originWidgetId: "widget-b",
        revision: 2,
      },
      activeScopeKey: "tenant-A::*::u1",
      groups,
      latestRevisionByGroup: { overview: 1 },
    });
    expect(hop2).toEqual({ accepted: false, reason: "loop_prevented" });

    const selfEcho = resolveLinkedGroupPropagation({
      event: {
        groupId: "overview",
        originWidgetId: "widget-a",
        scopeKey: "tenant-A::*::u1",
        dimensionKey: "facilityId",
        value: "court-1",
        revision: 2,
        hopCount: 0,
        visitedOrigins: ["widget-a"],
      },
      activeScopeKey: "tenant-A::*::u1",
      groups,
      latestRevisionByGroup: { overview: 1 },
    });
    expect(selfEcho).toEqual({ accepted: false, reason: "loop_prevented" });
  });
});

describe("ChartInteractionProvider four-tier isolation and scope switch reset", () => {
  it("isolates security/global/local/ephemeral tiers, ignores stale links, and clears on tenant switch", () => {
    const onValidatedDrill = vi.fn();
    let activeScope = { tenantId: "tenant-1", branchId: "br-1", actorId: "usr-1" };

    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <ChartInteractionProvider
        lockedScope={activeScope}
        linkedGroups={[{ groupId: "g1", allowedDimensionKeys: ["facilityId"], maxHops: 1 }]}
        allowedRoutePrefixes={["/venue/bookings"]}
        hasPermission={(p) => p === "bookings.view"}
        onValidatedDrill={onValidatedDrill}
      >
        {children}
      </ChartInteractionProvider>
    );

    const { result, rerender } = renderHook(() => useChartInteraction(), { wrapper });

    expect(Object.isFrozen(result.current.lockedScope)).toBe(true);
    expect(result.current.scopeKey).toBe(createScopeKey(activeScope));

    act(() => {
      result.current.setGlobalFilter("range", "30d");
      result.current.setWidgetLocalFilter("widget-a", "metric", "revenue");
      result.current.setInspected("widget-a", {
        seriesKey: "revenue",
        category: "Jan",
        value: 500,
      });
      result.current.setViewport("widget-a", { startIndex: 0, endIndex: 10 });
      result.current.applySemanticFilter("status", "Confirmed");
    });

    expect(result.current.globalFilters).toEqual({ range: "30d" });
    expect(result.current.localFilters["widget-a"]).toEqual({ metric: "revenue" });
    expect(result.current.localFilters["widget-b"]).toBeUndefined();
    expect(result.current.ephemeral.inspected?.datum.value).toBe(500);
    expect(result.current.ephemeral.viewport["widget-a"]).toEqual({
      startIndex: 0,
      endIndex: 10,
    });
    expect(result.current.ephemeral.appliedFilters).toEqual({ status: "Confirmed" });

    // Stale cross-tenant link ignored
    let staleOutcome;
    act(() => {
      staleOutcome = result.current.propagateLinkedFilter({
        groupId: "g1",
        originWidgetId: "widget-a",
        scopeKey: "tenant-2::br-9::usr-9",
        dimensionKey: "facilityId",
        value: "f-evil",
      });
    });
    expect(staleOutcome).toEqual({ accepted: false, reason: "scope_mismatch" });
    expect(result.current.linkedFilters).toEqual({});

    // Unauthorized/external drill rejected; valid internal drill forwarded
    act(() => {
      expect(
        result.current.executeDrilldown({
          originWidgetId: "widget-a",
          targetRoute: "https://attacker.example",
        }).allowed,
      ).toBe(false);
      expect(
        result.current.executeDrilldown({
          originWidgetId: "widget-a",
          targetRoute: "/venue/bookings/123",
          requiredPermission: "bookings.view",
        }),
      ).toEqual({ allowed: true, sanitizedRoute: "/venue/bookings/123" });
    });
    expect(onValidatedDrill).toHaveBeenCalledTimes(1);

    // Tenant switch hard-clears lower tiers synchronously
    activeScope = { tenantId: "tenant-2", branchId: "br-2", actorId: "usr-1" };
    rerender();
    expect(result.current.lockedScope.tenantId).toBe("tenant-2");
    expect(result.current.globalFilters).toEqual({});
    expect(result.current.localFilters).toEqual({});
    expect(result.current.linkedFilters).toEqual({});
    expect(result.current.ephemeral.inspected).toBeNull();
    expect(result.current.ephemeral.appliedFilters).toEqual({});
    expect(result.current.ephemeral.lastDrill).toBeNull();

    // Returning A -> B -> A with no writes in B must NOT restore stale Scope A state
    activeScope = { tenantId: "tenant-1", branchId: "br-1", actorId: "usr-1" };
    rerender();
    expect(result.current.lockedScope.tenantId).toBe("tenant-1");
    expect(result.current.globalFilters).toEqual({});
    expect(result.current.localFilters).toEqual({});
    expect(result.current.linkedFilters).toEqual({});
    expect(result.current.ephemeral.inspected).toBeNull();
    expect(result.current.ephemeral.viewport).toEqual({});
    expect(result.current.ephemeral.appliedFilters).toEqual({});
    expect(result.current.ephemeral.lastDrill).toBeNull();
  });

  it("ignores stale setters, linked broadcasts, and drilldowns captured before a scope switch", () => {
    const onValidatedDrill = vi.fn();
    let activeScope = { tenantId: "tenant-A", branchId: "br-1", actorId: "usr-1" };

    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <ChartInteractionProvider
        lockedScope={activeScope}
        linkedGroups={[{ groupId: "g1", allowedDimensionKeys: ["facilityId"], maxHops: 1 }]}
        allowedRoutePrefixes={["/venue/bookings"]}
        hasPermission={(p) => p === "bookings.view"}
        onValidatedDrill={onValidatedDrill}
      >
        {children}
      </ChartInteractionProvider>
    );

    const { result, rerender } = renderHook(() => useChartInteraction(), { wrapper });

    const staleSetGlobalFilter = result.current.setGlobalFilter;
    const staleSetWidgetLocalFilter = result.current.setWidgetLocalFilter;
    const stalePropagateLinkedFilter = result.current.propagateLinkedFilter;
    const staleExecuteDrilldown = result.current.executeDrilldown;

    activeScope = { tenantId: "tenant-B", branchId: "br-2", actorId: "usr-2" };
    rerender();

    act(() => {
      result.current.setGlobalFilter("range", "7d");
      result.current.setWidgetLocalFilter("widget-b", "metric", "bookings");
      result.current.propagateLinkedFilter({
        groupId: "g1",
        originWidgetId: "widget-b",
        dimensionKey: "facilityId",
        value: "court-b",
      });
    });

    let staleLinkResult;
    let staleDrillResult;
    act(() => {
      staleSetGlobalFilter("range", "365d");
      staleSetWidgetLocalFilter("widget-b", "metric", "evil");
      staleLinkResult = stalePropagateLinkedFilter({
        groupId: "g1",
        originWidgetId: "widget-a",
        dimensionKey: "facilityId",
        value: "court-evil",
      });
      staleDrillResult = staleExecuteDrilldown({
        originWidgetId: "widget-a",
        targetRoute: "/venue/bookings/999",
        requiredPermission: "bookings.view",
      });
    });

    expect(staleLinkResult).toEqual({ accepted: false, reason: "scope_mismatch" });
    expect(staleDrillResult).toEqual({ allowed: false, reason: "unauthorized" });
    expect(onValidatedDrill).not.toHaveBeenCalled();

    expect(result.current.globalFilters).toEqual({ range: "7d" });
    expect(result.current.localFilters["widget-b"]).toEqual({ metric: "bookings" });
    expect(result.current.linkedFilters.g1).toEqual({ facilityId: "court-b" });

    // Confirm Scope B's monotonic revision counter was not reset by the stale call.
    let staleRevResult;
    act(() => {
      staleRevResult = result.current.propagateLinkedFilter({
        groupId: "g1",
        originWidgetId: "widget-c",
        dimensionKey: "facilityId",
        value: "court-stale",
        revision: 1,
      });
    });
    expect(staleRevResult).toEqual({ accepted: false, reason: "stale_revision" });
    expect(result.current.linkedFilters.g1).toEqual({ facilityId: "court-b" });
  });
});
