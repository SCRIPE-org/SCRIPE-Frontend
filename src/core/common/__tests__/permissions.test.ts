import { describe, it, expect } from "vitest";
import {
  extractPermissionResource,
  hasPlatformSuperUserAccess,
  hasTenantSuperUserAccess,
  PAGE_PERMISSIONS,
  SYSTEM_PERMISSIONS,
  type UserRole,
} from "../types/permissions";

function role(roleCode: string, roleName = roleCode, isTenantSuperUser = false): UserRole {
  return {
    roleId: `id-${roleCode}`,
    roleCode,
    roleName,
    isTenantSuperUser,
    inheritedPermissions: [],
  };
}

describe("permissions helpers & PAGE_PERMISSIONS contracts", () => {
  describe("extractPermissionResource", () => {
    it("prefers explicitResource when present so multi-segment resources are preserved verbatim", () => {
      expect(extractPermissionResource("crm.opportunities.view", "crm.opportunities")).toBe(
        "crm.opportunities",
      );
      expect(extractPermissionResource("finance.payments.refund", "finance.payments")).toBe(
        "finance.payments",
      );
    });

    it("strips trailing action or .stage.override suffixes from dotted permission codes", () => {
      expect(extractPermissionResource("crm.opportunities.view")).toBe("crm.opportunities");
      expect(extractPermissionResource("crm.opportunities.stage.override")).toBe(
        "crm.opportunities",
      );
      expect(extractPermissionResource("users.view")).toBe("users");
      expect(extractPermissionResource("   ")).toBe("");
    });
  });

  describe("hasPlatformSuperUserAccess & hasTenantSuperUserAccess separation", () => {
    it("uses only the current platform grant, independent of protection and home roles", () => {
      const roles = [role("SYSTEM_SUPER_USER", "System Super User")];
      const home = { tenantId: null, isProtected: true, userTypeName: "System Super User" };
      expect(hasPlatformSuperUserAccess({ ...home, isSuperUser: false }, [], roles)).toBe(false);
      expect(hasPlatformSuperUserAccess(home, ["*"], roles)).toBe(false);
      expect(hasPlatformSuperUserAccess(null, ["*"], roles)).toBe(false);
      expect(hasPlatformSuperUserAccess({ tenantId: "", isSuperUser: true })).toBe(false);
      expect(hasPlatformSuperUserAccess({ isSuperUser: true })).toBe(false);
    });

    it("does not infer a tenant grant from a role code when the role flag is false or absent", () => {
      const principal = { tenantId: "tenant-1" };
      for (const code of ["TENANT_SUPER_USER", "T_SCRIPE_SA", "CUSTOM_SUPER_USER"]) {
        expect(hasTenantSuperUserAccess(principal, [role(code)])).toBe(false);
        expect(hasTenantSuperUserAccess(principal, [{ ...role(code), isTenantSuperUser: undefined }])).toBe(false);
      }
      const granted = [role("TENANT_SUPER_USER", "Tenant Super User", true)];
      expect(hasTenantSuperUserAccess(principal, granted)).toBe(true);
      expect(hasTenantSuperUserAccess({ ...principal, isTenantSuperUser: false }, granted)).toBe(false);
    });

    it("grants platform superuser exclusively when tenantId is absent", () => {
      expect(
        hasPlatformSuperUserAccess(
          { tenantId: null, isSuperUser: true },
          [],
          [role("SYSTEM_SUPER_USER", "System Super User")],
        ),
      ).toBe(true);

      expect(
        hasPlatformSuperUserAccess(
          { tenantId: "tenant-1", isSuperUser: true },
          ["*"],
          [role("TENANT_SUPER_USER", "superadmin", true)],
        ),
      ).toBe(false);
    });

    it("excludes SYSTEM_SUPER_USER, PLATFORM_SUPER_USER, superuser heuristic, and Supervisor from hasTenantSuperUserAccess", () => {
      expect(
        hasTenantSuperUserAccess({ tenantId: "tenant-1", isSuperUser: true }, [
          role("TENANT_SUPER_USER", "Tenant Super User", true),
        ]),
      ).toBe(true);

      expect(
        hasTenantSuperUserAccess({ tenantId: null, isSuperUser: true, isTenantSuperUser: true }, [
          role("TENANT_SUPER_USER", "Tenant Super User", true),
        ]),
      ).toBe(false);

      expect(
        hasTenantSuperUserAccess({ tenantId: "tenant-1", isSuperUser: false }, [
          role("SYSTEM_SUPER_USER"),
        ]),
      ).toBe(false);

      expect(
        hasTenantSuperUserAccess({ tenantId: "tenant-1", isSuperUser: false }, [
          role("PLATFORM_SUPER_USER"),
        ]),
      ).toBe(false);

      expect(
        hasTenantSuperUserAccess({ tenantId: "tenant-1", isSuperUser: false }, [
          role("Supervisor", "Supervisor", false),
        ]),
      ).toBe(false);

      expect(
        hasTenantSuperUserAccess({ tenantId: "tenant-1", isSuperUser: false }, [
          role("superadmin", "superadmin", false),
        ]),
      ).toBe(false);
    });
  });

  describe("PAGE_PERMISSIONS route alignment", () => {
    it("aligns backend controller & menu permissions across payouts, events, onboarding rules, gallery, tenant-plans, audit, security, and sso", () => {
      expect(PAGE_PERMISSIONS["/sso/continue"]).toEqual([]);
      expect(PAGE_PERMISSIONS["/entitlements/payouts"]).toEqual([
        SYSTEM_PERMISSIONS.TENANT_STRIPE_CONNECT_VIEW,
      ]);
      expect(PAGE_PERMISSIONS["/analytics/events"]).toEqual([
        SYSTEM_PERMISSIONS.ANALYTICS_EVENTS_VIEW,
      ]);
      expect(PAGE_PERMISSIONS["/entitlements/onboarding/rules"]).toEqual([
        SYSTEM_PERMISSIONS.ONBOARDING_RULES_VIEW,
      ]);
      expect(PAGE_PERMISSIONS["/customization/gallery"]).toEqual([
        `${SYSTEM_PERMISSIONS.THEMES_VIEW}|${SYSTEM_PERMISSIONS.TENANT_SETTINGS_VIEW}|${SYSTEM_PERMISSIONS.TENANT_SETTINGS_UPDATE}`,
      ]);
      expect(PAGE_PERMISSIONS["/entitlements/tenant-plans/create"]).toEqual([
        SYSTEM_PERMISSIONS.TENANT_PLANS_CREATE,
      ]);
      expect(PAGE_PERMISSIONS["/entitlements/tenant-plans/[id]/edit"]).toEqual([
        SYSTEM_PERMISSIONS.TENANT_PLANS_UPDATE,
      ]);
      expect(PAGE_PERMISSIONS["/audit"]).toEqual([SYSTEM_PERMISSIONS.AUDIT_VIEW]);
      expect(PAGE_PERMISSIONS["/security"]).toEqual([SYSTEM_PERMISSIONS.SECURITY_VIEW]);
    });
  });
});
