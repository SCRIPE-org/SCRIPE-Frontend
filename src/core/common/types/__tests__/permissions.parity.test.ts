import { describe, expect, it } from "vitest";
import {
  IDENTITY_PERMISSIONS,
  ENTITLEMENTS_PERMISSIONS,
  COMMUNICATION_PERMISSIONS,
  INTEGRATIONS_PERMISSIONS,
  MEDIA_PERMISSIONS,
  CUSTOMIZATION_PERMISSIONS,
  MONITORING_PERMISSIONS,
  ECOSYSTEM_PERMISSIONS,
  COMPLIANCE_PERMISSIONS,
  PLUGINS_PERMISSIONS,
  MARKETPLACE_PERMISSIONS,
  ORGANIZATION_CORE_PERMISSIONS,
  PARTY_KERNEL_PERMISSIONS,
  HRMS_PERMISSIONS,
  WORK_MANAGEMENT_PERMISSIONS,
  CUSTOM_FIELDS_PERMISSIONS,
  ANALYTICS_EVENTS_PERMISSIONS,
  VENUE_PERMISSIONS,
  CATALOG_PRICING_PERMISSIONS,
  FINANCE_PERMISSIONS,
  ACADEMY_PERMISSIONS,
  CRM_PERMISSIONS,
  DATA_TRANSFER_PERMISSIONS,
  SPORTS_CORE_PERMISSIONS,
  SYSTEM_PERMISSIONS,
  PAGE_PERMISSIONS,
} from "../permissions";
import { APP_ROUTE_MANIFEST } from "@core/config/app-route-manifest";

describe("SYSTEM_PERMISSIONS RBAC Integrity & Route Manifest Parity", () => {
  it("preserves ORGANIZATION_CORE_PERMISSIONS.TEAM_VIEW without Venue collision", () => {
    expect(SYSTEM_PERMISSIONS.TEAM_VIEW).toBe("teams.view");
    expect(VENUE_PERMISSIONS.VENUE_TEAM_VIEW).toBe("admins.view");
    expect(PAGE_PERMISSIONS["/organization/teams"]).toEqual(["teams.view"]);
  });

  it("has zero duplicate key collisions across module permission maps merged into SYSTEM_PERMISSIONS", () => {
    const sources: Array<[string, Record<string, string>]> = [
      ["IDENTITY_PERMISSIONS", IDENTITY_PERMISSIONS],
      ["ORGANIZATION_CORE_PERMISSIONS", ORGANIZATION_CORE_PERMISSIONS],
      ["SPORTS_CORE_PERMISSIONS", SPORTS_CORE_PERMISSIONS],
      ["ENTITLEMENTS_PERMISSIONS", ENTITLEMENTS_PERMISSIONS],
      ["COMMUNICATION_PERMISSIONS", COMMUNICATION_PERMISSIONS],
      ["INTEGRATIONS_PERMISSIONS", INTEGRATIONS_PERMISSIONS],
      ["MEDIA_PERMISSIONS", MEDIA_PERMISSIONS],
      ["CUSTOMIZATION_PERMISSIONS", CUSTOMIZATION_PERMISSIONS],
      ["MONITORING_PERMISSIONS", MONITORING_PERMISSIONS],
      ["ECOSYSTEM_PERMISSIONS", ECOSYSTEM_PERMISSIONS],
      ["COMPLIANCE_PERMISSIONS", COMPLIANCE_PERMISSIONS],
      ["PLUGINS_PERMISSIONS", PLUGINS_PERMISSIONS],
      ["MARKETPLACE_PERMISSIONS", MARKETPLACE_PERMISSIONS],
      ["PARTY_KERNEL_PERMISSIONS", PARTY_KERNEL_PERMISSIONS],
      ["HRMS_PERMISSIONS", HRMS_PERMISSIONS],
      ["WORK_MANAGEMENT_PERMISSIONS", WORK_MANAGEMENT_PERMISSIONS],
      ["CUSTOM_FIELDS_PERMISSIONS", CUSTOM_FIELDS_PERMISSIONS],
      ["ANALYTICS_EVENTS_PERMISSIONS", ANALYTICS_EVENTS_PERMISSIONS],
      ["VENUE_PERMISSIONS", VENUE_PERMISSIONS],
      ["CATALOG_PRICING_PERMISSIONS", CATALOG_PRICING_PERMISSIONS],
      ["FINANCE_PERMISSIONS", FINANCE_PERMISSIONS],
      ["ACADEMY_PERMISSIONS", ACADEMY_PERMISSIONS],
      ["CRM_PERMISSIONS", CRM_PERMISSIONS],
      ["DATA_TRANSFER_PERMISSIONS", DATA_TRANSFER_PERMISSIONS],
    ];

    const seen = new Map<string, { source: string; value: string }>();
    const collisions: string[] = [];

    for (const [sourceName, map] of sources) {
      for (const [key, value] of Object.entries(map)) {
        const prev = seen.get(key);
        if (prev && prev.value !== value) {
          collisions.push(
            `${key}: ${prev.source}="${prev.value}" overwritten by ${sourceName}="${value}"`,
          );
        }
        seen.set(key, { source: sourceName, value });
      }
    }

    expect(collisions).toEqual([]);
  });

  it("binds HRMS legacy alias routes to canonical backend menuRouteKeys", () => {
    const jobs = APP_ROUTE_MANIFEST.find((e) => e.pattern === "/hrms/jobs");
    const staff = APP_ROUTE_MANIFEST.find((e) => e.pattern === "/hrms/staff-members");
    expect(jobs?.menuRouteKey).toBe("/hrms/job-positions");
    expect(staff?.menuRouteKey).toBe("/hrms/employees");
  });
});
