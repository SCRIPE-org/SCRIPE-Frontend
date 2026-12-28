import React from "react";
import { renderHook } from "@testing-library/react";
import { describe, it, expect, beforeEach } from "vitest";
import { PermissionProvider, usePermissions } from "../permission-provider";
import type { SessionProfile } from "@core/common/types/session-profile.types";
import { SYSTEM_PERMISSIONS } from "@core/common/types/permissions";
import { matchesManifestPattern } from "@core/config/app-route-manifest";
import { useAppStore } from "@core/store/useAppStore";

const operationalUser: SessionProfile = {
  id: "operator-1",
  username: "operator",
  tenantId: null,
  firstName: "",
  lastName: "",
  fullName: "",
  displayName: "operator",
  phoneNumber: "",
  userTypeName: "",
  principalType: "user",
  isOperationalUser: true,
};

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <PermissionProvider>{children}</PermissionProvider>
);

describe("PermissionProvider - Superuser and PBAC security tests", () => {
  beforeEach(() => {
    useAppStore.setState({
      permissions: [],
      roles: [],
      user: operationalUser,
      principalType: "user",
      isAuthTransitioning: false,
      isAuthenticated: true,
      _hasHydrated: true,
    });
  });

  it("should NOT confer platform superuser status to a user simply named superuser", () => {
    useAppStore.setState({
      user: {
        ...operationalUser,
        id: "123",
        username: "superadmin",
        isProtected: false,
        tenantId: null,
      },
      permissions: ["tenants.view_self" as any],
      roles: [{ id: "1", roleCode: "TENANT_USER", roleName: "Tenant User" }] as any,
    });

    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <PermissionProvider>{children}</PermissionProvider>
    );

    const { result } = renderHook(() => usePermissions(), { wrapper });

    expect(result.current.isPlatformSuperUser).toBe(false);
    expect(result.current.isSuperUser).toBe(false);
    expect(result.current.hasPermission("tenants.delete" as any)).toBe(false);
    expect(result.current.hasPermission("tenants.view_self" as any)).toBe(true);
  });

  it("honors an explicit server platform grant for an operational user without a tenant", () => {
    useAppStore.setState({
      user: {
        ...operationalUser,
        id: "root-1",
        username: "system_operator",
        isProtected: true,
        isSuperUser: true,
        tenantId: null,
      },
      permissions: [],
      roles: [],
    });

    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <PermissionProvider>{children}</PermissionProvider>
    );

    const { result } = renderHook(() => usePermissions(), { wrapper });

    expect(result.current.isPlatformSuperUser).toBe(true);
    expect(result.current.isSuperUser).toBe(true);
    expect(result.current.hasPermission("any.unlisted.permission" as any)).toBe(true);
  });

  it("should never confer platform superuser to a tenant-scoped user even if isProtected is true", () => {
    useAppStore.setState({
      user: {
        ...operationalUser,
        id: "tenant-user-1",
        username: "superadmin",
        isProtected: true,
        isSuperUser: false,
        isTenantSuperUser: true,
        tenantId: "tenant-abc",
      },
      permissions: ["tenants.view_self" as any],
      roles: [{ id: "2", roleCode: "TENANT_SUPER_USER", roleName: "Tenant Super User" }] as any,
    });

    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <PermissionProvider>{children}</PermissionProvider>
    );

    const { result } = renderHook(() => usePermissions(), { wrapper });

    expect(result.current.isPlatformSuperUser).toBe(false);
    expect(result.current.isSuperUser).toBe(false);
    expect(result.current.isTenantSuperUser).toBe(true);
    expect(result.current.hasPermission("tenants.view_self" as any)).toBe(true);
    expect(result.current.hasPermission("tenants.delete" as any)).toBe(false);
  });

  it("does not elevate a protected platform user without a server grant", () => {
    useAppStore.setState({ user: { ...operationalUser, isProtected: true } });
    const { result } = renderHook(() => usePermissions(), { wrapper });

    expect(result.current.isPlatformSuperUser).toBe(false);
    expect(result.current.isSuperUser).toBe(false);
    expect(result.current.hasPermission("tenants.delete" as any)).toBe(false);
  });

  it.each([
    { label: "role name alone", accountFlag: undefined, roleFlag: undefined },
    { label: "explicit membership denial", accountFlag: false, roleFlag: true },
  ])("rejects tenant elevation with $label", ({ accountFlag, roleFlag }) => {
    useAppStore.setState({
      user: { ...operationalUser, tenantId: "tenant-abc", isTenantSuperUser: accountFlag },
      roles: [
        {
          roleId: "2",
          roleName: "Tenant Super User",
          roleCode: "TENANT_SUPER_USER",
          isTenantSuperUser: roleFlag,
          inheritedPermissions: [],
        },
      ],
    });
    const { result } = renderHook(() => usePermissions(), { wrapper });

    expect(result.current.isTenantSuperUser).toBe(false);
    expect(result.current.isPlatformSuperUser).toBe(false);
    expect(result.current.hasPermission("tenants.delete" as any)).toBe(false);
  });

  it("should evaluate page access with decoupled tenant view vs view_self permissions", () => {
    // User with only tenants.view_self
    useAppStore.setState({
      user: {
        ...operationalUser,
        id: "tenant-user-1",
        username: "tenantuser",
        isProtected: false,
        tenantId: "tenant-abc",
      },
      permissions: ["tenants.view_self" as any],
      roles: [{ id: "2", roleCode: "TENANT_USER", roleName: "Tenant User" }] as any,
    });

    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <PermissionProvider>{children}</PermissionProvider>
    );

    const { result, rerender } = renderHook(() => usePermissions(), { wrapper });

    // Cannot access the global tenants list (/tenants requires tenants.view)
    expect(result.current.canAccessPage("/tenants")).toBe(false);

    // Can access own tenant details (/tenants/[id] accepts tenants.view|tenants.view_self|tenants.view_details)
    expect(result.current.canAccessPage("/tenants/tenant-abc")).toBe(true);

    // /overview requires dashboard.view (aligned with IdentityMenuProvider.UserGroups.cs)
    expect(result.current.canAccessPage("/overview")).toBe(false);

    // Now grant tenants.view and dashboard.view (e.g. platform operator)
    useAppStore.setState({
      permissions: ["tenants.view" as any, SYSTEM_PERMISSIONS.DASHBOARD_VIEW as any],
    });
    rerender();

    // Now can access global tenants list and /overview
    expect(result.current.canAccessPage("/tenants")).toBe(true);
    expect(result.current.canAccessPage("/tenants/tenant-abc")).toBe(true);
    expect(result.current.canAccessPage("/overview")).toBe(true);
  });

  it("fails closed for unmapped routes, unknown subpaths, and prototype property keys", () => {
    useAppStore.setState({
      permissions: ["roles.view", "tenants.view"] as any,
      isAuthenticated: true,
    });

    const { result } = renderHook(() => usePermissions(), { wrapper });

    expect(result.current.canAccessPage("/totally-unknown-route")).toBe(false);
    expect(result.current.canAccessPage("/crm/unknown-subpage")).toBe(false);
    expect(result.current.canAccessPage("/settings/not-real")).toBe(false);
    expect(result.current.canAccessPage("/__proto__")).toBe(false);
    expect(result.current.canAccessPage("/toString")).toBe(false);
    expect(result.current.canAccessPage("/constructor")).toBe(false);
  });

  it("normalizes trailing slashes and query strings without bypassing PBAC", () => {
    useAppStore.setState({
      permissions: ["roles.view"] as any,
      isAuthenticated: true,
    });

    const { result } = renderHook(() => usePermissions(), { wrapper });

    expect(result.current.canAccessPage("/roles/")).toBe(true);
    expect(result.current.canAccessPage("/roles?tab=members#top")).toBe(true);
    expect(result.current.canAccessPage("/tenants/")).toBe(false);
    expect(result.current.canAccessPage("/tenants/tenant-abc/?step=1")).toBe(false);
  });

  it("supports multi-segment dynamic routes, catch-all pattern helpers, and empty-permission mapped shell routes", () => {
    useAppStore.setState({
      permissions: [],
      isAuthenticated: true,
    });

    const { result, rerender } = renderHook(() => usePermissions(), { wrapper });

    // Explicitly mapped non-privileged shell routes (`[]`) allow any authenticated user
    expect(result.current.canAccessPage("/hub")).toBe(true);
    expect(result.current.canAccessPage("/account/security")).toBe(true);

    // Multi-segment dynamic route requires its permission and fails closed without it
    expect(result.current.canAccessPage("/plugins/inst-1/settings")).toBe(false);
    useAppStore.setState({
      permissions: [SYSTEM_PERMISSIONS.PLUGINS_INSTALLED_CONFIGURE] as any,
    });
    rerender();
    expect(result.current.canAccessPage("/plugins/inst-1/settings")).toBe(true);

    // Catch-all pattern helper matches [...slug] and [[...slug]] accurately
    expect(matchesManifestPattern("/docs/api/v1/auth", "/docs/[...slug]")).toBe(true);
    expect(matchesManifestPattern("/docs", "/docs/[...slug]")).toBe(false);
    expect(matchesManifestPattern("/docs", "/docs/[[...slug]]")).toBe(true);
  });

  it("authorizes /venue strictly with venue-dashboard.view and fails closed for other Venue permissions", () => {
    useAppStore.setState({
      permissions: [SYSTEM_PERMISSIONS.FACILITY_VIEW] as any,
      isAuthenticated: true,
    });

    const { result, rerender } = renderHook(() => usePermissions(), { wrapper });
    expect(result.current.canAccessPage("/venue")).toBe(false);

    useAppStore.setState({
      permissions: [SYSTEM_PERMISSIONS.VENUE_PROFILE_VIEW] as any,
    });
    rerender();
    expect(result.current.canAccessPage("/venue")).toBe(false);

    useAppStore.setState({
      permissions: [SYSTEM_PERMISSIONS.VENUE_DASHBOARD_VIEW] as any,
    });
    rerender();
    expect(result.current.canAccessPage("/venue")).toBe(true);
  });

  it("enforces aligned PAGE_PERMISSIONS on payouts, analytics events, onboarding rules, customization gallery, sso continue, and tenant audit/security", () => {
    useAppStore.setState({
      user: {
        ...operationalUser,
        id: "tenant-user-1",
        tenantId: "tenant-1",
        isSuperUser: false,
      },
      permissions: [SYSTEM_PERMISSIONS.BILLING_MANAGE, SYSTEM_PERMISSIONS.ANALYTICS_VIEW] as any,
      roles: [
        {
          roleId: "role-ta",
          roleCode: "TENANT_USER",
          roleName: "Tenant User",
          inheritedPermissions: [],
        },
      ],
      isAuthenticated: true,
    });

    const { result, rerender } = renderHook(() => usePermissions(), { wrapper });

    // Authenticated shell SSO relay allows entry; stale permissions on payouts/events fail closed
    expect(result.current.canAccessPage("/sso/continue")).toBe(true);
    expect(result.current.canAccessPage("/entitlements/payouts")).toBe(false);
    expect(result.current.canAccessPage("/analytics/events")).toBe(false);
    expect(result.current.canAccessPage("/entitlements/onboarding/rules")).toBe(false);
    expect(result.current.canAccessPage("/customization/gallery")).toBe(false);
    expect(result.current.canAccessPage("/audit")).toBe(false);
    expect(result.current.canAccessPage("/security")).toBe(false);

    useAppStore.setState({
      permissions: [
        SYSTEM_PERMISSIONS.TENANT_STRIPE_CONNECT_VIEW,
        SYSTEM_PERMISSIONS.ANALYTICS_EVENTS_VIEW,
        SYSTEM_PERMISSIONS.ONBOARDING_RULES_VIEW,
        SYSTEM_PERMISSIONS.TENANT_SETTINGS_UPDATE,
        SYSTEM_PERMISSIONS.AUDIT_VIEW,
        SYSTEM_PERMISSIONS.SECURITY_VIEW,
      ] as any,
    });
    rerender();

    expect(result.current.canAccessPage("/entitlements/payouts")).toBe(true);
    expect(result.current.canAccessPage("/analytics/events")).toBe(true);
    expect(result.current.canAccessPage("/entitlements/onboarding/rules")).toBe(true);
    expect(result.current.canAccessPage("/customization/gallery")).toBe(true);
    expect(result.current.canAccessPage("/audit")).toBe(true);
    expect(result.current.canAccessPage("/security")).toBe(true);
  });
});
