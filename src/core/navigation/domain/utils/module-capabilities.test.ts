import { describe, expect, it } from "vitest";
import { WorkspaceGroup } from "../entities/WorkspaceGroup";
import type { AuthorizedRouteDescriptor } from "../interfaces/INavigationRepository";
import { resolveNavigationFeatureAvailability } from "./module-capabilities";

function createWorkspaceGroup(workspaceKey: string, homeRoute: string): WorkspaceGroup {
  return new WorkspaceGroup({
    workspaceId: `ws-${workspaceKey}`,
    workspaceKey,
    workspaceNameEn: workspaceKey,
    workspaceNameAr: workspaceKey,
    workspaceIcon: "Building2",
    workspaceSortOrder: 30,
    colorHue: null,
    colorChroma: null,
    menuItems: [],
    isLocked: false,
    homeRoute,
    platformHomeRoute: null,
    isPinned: false,
    pinSortOrder: null,
    accessibleItemCount: 1,
    lockReason: "None",
  });
}

describe("resolveNavigationFeatureAvailability", () => {
  it("resolves Venue.Enabled=true and Finance.Enabled=false independently inside the venue workspace", () => {
    const snapshot = {
      routesLoaded: true,
      isAuthenticated: true,
      workspaceGroups: [createWorkspaceGroup("venue", "/venue")],
      routeDescriptors: new Map<string, AuthorizedRouteDescriptor>([
        [
          "/venue/resources",
          {
            route: "/venue/resources",
            workspaceKey: "venue",
            requiredFeature: "Venue.Enabled",
            accessState: "authorized",
            requiresTenantContext: true,
          },
        ],
        [
          "/venue/money/receivables",
          {
            route: "/venue/money/receivables",
            workspaceKey: "venue",
            requiredFeature: "Finance.Enabled",
            accessState: "feature_disabled",
            requiresTenantContext: true,
          },
        ],
      ]),
    };

    expect(
      resolveNavigationFeatureAvailability(snapshot, {
        workspaceKey: "venue",
        featureFlag: "Venue.Enabled",
        routePrefixes: ["/venue/resources"],
      }),
    ).toBe(true);

    expect(
      resolveNavigationFeatureAvailability(snapshot, {
        workspaceKey: "finance",
        featureFlag: "Finance.Enabled",
        routePrefixes: ["/finance", "/venue/money"],
      }),
    ).toBe(false);
  });

  it("evaluates descriptors without requiredFeature by workspaceKey or routePrefix", () => {
    const snapshot = {
      routesLoaded: true,
      isAuthenticated: true,
      workspaceGroups: [] as WorkspaceGroup[],
      routeDescriptors: new Map<string, AuthorizedRouteDescriptor>([
        [
          "/catalog-pricing",
          {
            route: "/catalog-pricing",
            workspaceKey: "catalog-pricing",
            requiredFeature: "",
            accessState: "feature_disabled",
            requiresTenantContext: true,
          },
        ],
      ]),
    };

    expect(
      resolveNavigationFeatureAvailability(snapshot, {
        workspaceKey: "catalog-pricing",
        featureFlag: "CatalogPricing.Enabled",
        routePrefixes: ["/catalog-pricing"],
      }),
    ).toBe(false);
  });
});
