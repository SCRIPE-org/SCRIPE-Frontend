/**
 * Permission Types - Dynamic RBAC System
 *
 * Permissions are loaded dynamically from the backend.
 * Format: "resource.action" (e.g., "admins.create", "roles.view")
 *
 * ╔══════════════════════════════════════════════════════════════╗
 * ║  MODULAR ARCHITECTURE: Each parent module defines its own   ║
 * ║  permissions in `src/modules/{module}/permissions.ts`.      ║
 * ║  This central file wires them all together.                 ║
 * ╚══════════════════════════════════════════════════════════════╝
 */

// ── Module permission imports ─────────────────────────────────────────────────
import { IDENTITY_PERMISSIONS } from "@modules/identity/permission-constants";
import { ENTITLEMENTS_PERMISSIONS } from "@modules/entitlements/permission-constants";
import { COMMUNICATION_PERMISSIONS } from "@modules/communication/permission-constants";
import { INTEGRATIONS_PERMISSIONS } from "@modules/integrations/permission-constants";
import { MEDIA_PERMISSIONS } from "@modules/media/permission-constants";
import { CUSTOMIZATION_PERMISSIONS } from "@modules/customization/permission-constants";
import { MONITORING_PERMISSIONS } from "@modules/monitoring/permission-constants";
import { ECOSYSTEM_PERMISSIONS } from "@modules/ecosystem/permission-constants";
import { COMPLIANCE_PERMISSIONS } from "@modules/compliance/permission-constants";
import { PLUGINS_PERMISSIONS } from "@modules/plugins/permission-constants";
import { MARKETPLACE_PERMISSIONS } from "@modules/marketplace/permission-constants";

import { PARTY_KERNEL_PERMISSIONS } from "@modules/party-kernel/permission-constants";
import { ORGANIZATION_CORE_PERMISSIONS } from "@modules/organization-core/permission-constants";
import { HRMS_PERMISSIONS } from "@modules/hrms/permission-constants";
import { WORK_MANAGEMENT_PERMISSIONS } from "@modules/work-management/permission-constants";
import { CUSTOM_FIELDS_PERMISSIONS } from "@modules/custom-fields/permission-constants";
import { ANALYTICS_EVENTS_PERMISSIONS } from "@modules/analytics/permission-constants";
import { VENUE_PERMISSIONS } from "@modules/venue/permission-constants";
import { CATALOG_PRICING_PERMISSIONS } from "@modules/catalog-pricing/permission-constants";
import { FINANCE_PERMISSIONS } from "@modules/finance/permission-constants";
import { ACADEMY_PERMISSIONS } from "@modules/academy/shared/permission-constants";
import { CRM_PERMISSIONS } from "@modules/crm/shared/src/constants/permission-constants";

// ── Re-export individual module permissions for direct access ─────────────────
export {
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
};

// ── Types ─────────────────────────────────────────────────────────────────────

/**
 * Permission code format: "resource.action"
 * Examples: "admins.view", "admins.create", "roles.manage_permissions"
 */
export type PermissionCode = string;

/**
 * Permission entity from backend
 */
export interface Permission {
  id: string;
  resource: string;
  action: string;
  code: string; // "admins.create"
  defaultScope: string;
  description?: string;
  category?: string; // "Admin Management"
  displayOrder: number;
}

/**
 * Role entity from backend
 */
export interface Role {
  id: string;
  name: string;
  code: string;
  description?: string;
  tenantId?: string;
  tenantName?: string;
  isSystem: boolean;
  priority: number;
  isActive: boolean;
  createdAt: string;
  permissions: RolePermission[];
}

/**
 * Role permission assignment
 */
export interface RolePermission {
  permissionId: string;
  permissionCode: string;
  scope?: string;
}

/**
 * Admin role assignment (for user's roles)
 */
export interface AdminRole {
  roleId: string;
  roleName: string;
  roleCode: string;
  tenantId?: string;
  tenantName?: string;
  expiresAt?: string;
  isTenantSuperAdmin?: boolean;
  priority?: number;
  inheritedPermissions: PermissionCode[];
}

/** Minimal user shape needed for super-admin privilege evaluation. */
export interface SuperAdminPrincipalLike {
  tenantId?: string | null;
  isProtected?: boolean | null;
  isSuperAdmin?: boolean | null;
  isTenantSuperAdmin?: boolean | null;
  adminTypeName?: string | null;
}

/**
 * Evaluates whether the session principal is a platform-level super admin.
 * Strictly requires NO tenantId (tenant-scoped admins can never elevate to platform SA),
 * and never trusts username heuristics.
 */
export function isPlatformSuperAdminUser(
  user: SuperAdminPrincipalLike | null | undefined,
  permissions: readonly PermissionCode[] = [],
  roles: readonly AdminRole[] = [],
): boolean {
  if (user?.tenantId) {
    return false;
  }

  return (
    permissions.includes("*") ||
    roles.some((r) => r.roleCode === "SYSTEM_SUPER_ADMIN" || r.roleName === "System Super Admin") ||
    user?.isProtected === true ||
    user?.isSuperAdmin === true ||
    user?.adminTypeName?.toLowerCase() === "system super admin"
  );
}

/**
 * Evaluates whether the session principal is a tenant-scoped super admin.
 * Uses authoritative backend flags (`isTenantSuperAdmin`) and exact super-admin role codes
 * rather than brittle `"super"` substring checks that falsely match `"Supervisor"` or `"Support"`.
 */
export function isTenantSuperAdminUser(
  user: SuperAdminPrincipalLike | null | undefined,
  roles: readonly AdminRole[] = [],
): boolean {
  if (!user?.tenantId) {
    return false;
  }

  if (user?.isTenantSuperAdmin === true) {
    return true;
  }

  return roles.some(
    (r) =>
      r.roleCode !== "SYSTEM_SUPER_ADMIN" &&
      r.roleCode !== "PLATFORM_SUPER_ADMIN" &&
      (r.isTenantSuperAdmin === true ||
        r.roleCode === "TENANT_SUPER_ADMIN" ||
        r.roleCode === "T_SCRIPE_SA" ||
        Boolean(r.roleCode?.endsWith("_SUPER_ADMIN"))),
  );
}

/**
 * Resolves the canonical `Permission.Resource` from an explicit `resource` property
 * or a permission `code` (supporting dotted resources like `"crm.opportunities.read"`
 * and multi-segment actions like `"crm.opportunities.stage.override"`).
 */
export function extractPermissionResource(code: string, explicitResource?: string | null): string {
  const trimmedExplicit = explicitResource?.trim();
  if (trimmedExplicit) {
    return trimmedExplicit;
  }

  const trimmedCode = code.trim();
  if (!trimmedCode) {
    return "";
  }

  if (trimmedCode.toLowerCase().endsWith(".stage.override")) {
    return trimmedCode.slice(0, trimmedCode.length - ".stage.override".length);
  }

  const lastDot = trimmedCode.lastIndexOf(".");
  return lastDot > 0 ? trimmedCode.slice(0, lastDot) : trimmedCode;
}

// ── Permission helpers ────────────────────────────────────────────────────────

/**
 * Check if a permission code matches a pattern
 * Supports wildcards: "admins.*" matches "admins.view", "admins.create", etc.
 */
export function matchesPermission(
  userPermission: PermissionCode,
  requiredPermission: PermissionCode,
): boolean {
  // Superadmin wildcard
  if (userPermission === "*") return true;

  // Exact match
  if (userPermission === requiredPermission) return true;

  // Wildcard pattern: "admins.*" matches "admins.view"
  if (userPermission.endsWith(".*")) {
    const resource = userPermission.slice(0, -2);
    return requiredPermission.startsWith(resource + ".");
  }

  return false;
}

/**
 * Check if user has a specific permission.
 * Supports '|' alternatives (OR logic) and '&' / '+' combinations (AND logic).
 */
export function hasPermission(
  userPermissions: PermissionCode[],
  requiredPermission: PermissionCode,
): boolean {
  if (!requiredPermission || requiredPermission.trim() === "") return true;

  if (requiredPermission.includes("|")) {
    const alternatives = requiredPermission
      .split("|")
      .map((s) => s.trim())
      .filter(Boolean);
    return alternatives.some((alt) => hasPermission(userPermissions, alt));
  }

  if (requiredPermission.includes("&") || requiredPermission.includes("+")) {
    const tokens = requiredPermission
      .split(/[&+]/)
      .map((s) => s.trim())
      .filter(Boolean);
    return tokens.every((token) => hasPermission(userPermissions, token));
  }

  return userPermissions.some((p) => matchesPermission(p, requiredPermission));
}

/**
 * Check if user has ANY of the specified permissions
 */
export function hasAnyPermission(
  userPermissions: PermissionCode[],
  requiredPermissions: PermissionCode[],
): boolean {
  return requiredPermissions.some((required) => hasPermission(userPermissions, required));
}

/**
 * Check if user has ALL of the specified permissions
 */
export function hasAllPermissions(
  userPermissions: PermissionCode[],
  requiredPermissions: PermissionCode[],
): boolean {
  return requiredPermissions.every((required) => hasPermission(userPermissions, required));
}

// ── Aggregated permission constants ───────────────────────────────────────────

/**
 * Aggregated permission constants from ALL modules.
 * Use this for backward compatibility. For new code, prefer
 * importing directly from the module (e.g., IDENTITY_PERMISSIONS).
 */
export const DATA_TRANSFER_PERMISSIONS = {
  DATATRANSFER_JOBS_VIEW: "datatransfer.jobs.view",
  DATATRANSFER_JOBS_MANAGE: "datatransfer.jobs.manage",
  DATATRANSFER_PRESETS_VIEW: "datatransfer.presets.view",
  DATATRANSFER_PRESETS_MANAGE: "datatransfer.presets.manage",
  DATATRANSFER_MIGRATIONS_EXECUTE: "datatransfer.migrations.execute",
  JOBS_VIEW: "datatransfer.jobs.view",
  JOBS_MANAGE: "datatransfer.jobs.manage",
  PRESETS_VIEW: "datatransfer.presets.view",
  PRESETS_MANAGE: "datatransfer.presets.manage",
  MIGRATIONS_EXECUTE: "datatransfer.migrations.execute",
} as const;

export const SPORTS_CORE_PERMISSIONS = {
  SPORTS_CORE_SPORTS_VIEW: "sports-core.sports.view",
  SPORTS_CORE_SPORTS_MANAGE: "sports-core.sports.manage",
} as const;

export const SYSTEM_PERMISSIONS = {
  ...IDENTITY_PERMISSIONS,
  ...ORGANIZATION_CORE_PERMISSIONS,
  ...SPORTS_CORE_PERMISSIONS,
  ...ENTITLEMENTS_PERMISSIONS,
  ...COMMUNICATION_PERMISSIONS,
  ...INTEGRATIONS_PERMISSIONS,
  ...MEDIA_PERMISSIONS,
  ...CUSTOMIZATION_PERMISSIONS,
  ...MONITORING_PERMISSIONS,
  ...ECOSYSTEM_PERMISSIONS,
  ...COMPLIANCE_PERMISSIONS,
  ...PLUGINS_PERMISSIONS,
  ...MARKETPLACE_PERMISSIONS,
  ...PARTY_KERNEL_PERMISSIONS,
  ...HRMS_PERMISSIONS,
  ...WORK_MANAGEMENT_PERMISSIONS,
  ...CUSTOM_FIELDS_PERMISSIONS,
  ...ANALYTICS_EVENTS_PERMISSIONS,
  ...VENUE_PERMISSIONS,
  ...CATALOG_PRICING_PERMISSIONS,
  ...FINANCE_PERMISSIONS,
  VENUE_REPORTS_VIEW: "venue-reports.view",
  ...ACADEMY_PERMISSIONS,
  ...CRM_PERMISSIONS,
  ...DATA_TRANSFER_PERMISSIONS,
} as const;

// ── Page permission mapping ───────────────────────────────────────────────────

/**
 * Page permission mapping (for RouteGuard)
 * Maps routes to required permissions
 */
export const PAGE_PERMISSIONS: Record<string, PermissionCode[]> = {
  "/": [], // Authenticated entry (redirects / renders hub/workspace shell)
  "/login": [], // Public
  "/settings": [],
  "/account": [],
  "/account/dossier": [],
  "/account/security": [],
  "/account/sessions": [],
  "/account/governance": [],
  "/account/activity": [],
  "/account/preferences": [],
  "/account/notifications": [],
  "/account/plan": [],
  "/account/integrations": [],
  "/account/integrations/new": [],
  "/account/integrations/[id]": [],

  // Identity & Access
  "/admins": [SYSTEM_PERMISSIONS.ADMINS_VIEW],
  "/roles": [SYSTEM_PERMISSIONS.ROLES_VIEW],
  "/roles/[id]": [SYSTEM_PERMISSIONS.ROLES_VIEW],
  "/settings/permissions": [SYSTEM_PERMISSIONS.PERMISSIONS_VIEW],
  "/tenants": [SYSTEM_PERMISSIONS.TENANTS_VIEW],
  "/tenants/create": [SYSTEM_PERMISSIONS.TENANTS_CREATE],
  "/tenants/[id]": [
    `${SYSTEM_PERMISSIONS.TENANTS_VIEW}|${SYSTEM_PERMISSIONS.TENANTS_VIEW_SELF}|${SYSTEM_PERMISSIONS.TENANTS_VIEW_DETAILS}`,
  ],
  "/domains": [SYSTEM_PERMISSIONS.TENANTS_VIEW],
  "/customer-accounts": [SYSTEM_PERMISSIONS.CUSTOMER_ACCOUNTS_VIEW],
  "/user-groups": [SYSTEM_PERMISSIONS.USER_GROUPS_VIEW],
  "/user-groups/[id]": [SYSTEM_PERMISSIONS.USER_GROUPS_VIEW],
  "/settings/identity-providers": [SYSTEM_PERMISSIONS.IDENTITY_PROVIDERS_VIEW],
  "/settings/identity-providers/create": [SYSTEM_PERMISSIONS.IDENTITY_PROVIDERS_CREATE],
  "/settings/identity-providers/[id]": [SYSTEM_PERMISSIONS.IDENTITY_PROVIDERS_VIEW],
  "/settings/oauth-apps": [SYSTEM_PERMISSIONS.OAUTH_APPS_VIEW],
  "/settings/oauth-apps/create": [SYSTEM_PERMISSIONS.OAUTH_APPS_CREATE],
  "/settings/oauth-apps/[id]": [SYSTEM_PERMISSIONS.OAUTH_APPS_VIEW],

  // Monitoring & Analytics pages
  "/overview": [SYSTEM_PERMISSIONS.DASHBOARD_VIEW],
  "/dashboard": [SYSTEM_PERMISSIONS.DASHBOARD_VIEW],
  "/audit": [SYSTEM_PERMISSIONS.AUDIT_VIEW],
  "/security": [SYSTEM_PERMISSIONS.SECURITY_VIEW],
  "/analytics": [SYSTEM_PERMISSIONS.ANALYTICS_VIEW],
  "/platform-health": [SYSTEM_PERMISSIONS.OBSERVABILITY_VIEW],

  // Customization
  "/customization/branding": [SYSTEM_PERMISSIONS.TENANT_SETTINGS_VIEW],
  // Retired tombstone (SCRIPE-825): retained for BE menu parity until IdentityMenuProvider drops /customizer
  "/customizer": [SYSTEM_PERMISSIONS.TENANT_SETTINGS_VIEW],
  "/customization/themes": [SYSTEM_PERMISSIONS.THEMES_VIEW],
  "/customization/gallery": [
    `${SYSTEM_PERMISSIONS.THEMES_VIEW}|${SYSTEM_PERMISSIONS.TENANT_SETTINGS_VIEW}|${SYSTEM_PERMISSIONS.TENANT_SETTINGS_UPDATE}`,
  ],
  "/customization/menus": [SYSTEM_PERMISSIONS.MENUS_VIEW],
  "/customization/menus/customize": [SYSTEM_PERMISSIONS.MENUS_CUSTOMIZE],

  // Entitlements
  "/entitlements/editions": [SYSTEM_PERMISSIONS.EDITIONS_VIEW],
  "/entitlements/editions/compare": [SYSTEM_PERMISSIONS.EDITIONS_VIEW],
  "/entitlements/editions/[id]": [SYSTEM_PERMISSIONS.EDITIONS_VIEW],
  "/entitlements/features": [SYSTEM_PERMISSIONS.FEATURES_VIEW],

  "/entitlements/subscriptions/[tenantId]": [SYSTEM_PERMISSIONS.SUBSCRIPTIONS_VIEW],
  "/entitlements/overrides/[tenantId]": [SYSTEM_PERMISSIONS.FEATURES_OVERRIDE],
  "/entitlements/invoices": [SYSTEM_PERMISSIONS.INVOICES_VIEW],

  "/entitlements/billing-hub": [SYSTEM_PERMISSIONS.BILLING_DASHBOARD_VIEW],
  "/payment-gateways": [SYSTEM_PERMISSIONS.PAYMENT_GATEWAYS_MANAGE],
  "/entitlements/payouts": [SYSTEM_PERMISSIONS.TENANT_STRIPE_CONNECT_VIEW],
  "/entitlements/tenant-plans": [SYSTEM_PERMISSIONS.TENANT_PLANS_VIEW],
  "/entitlements/tenant-plans/compare": [SYSTEM_PERMISSIONS.TENANT_PLANS_VIEW],
  "/entitlements/tenant-plans/[id]": [SYSTEM_PERMISSIONS.TENANT_PLANS_VIEW],
  "/entitlements/tenant-feature-definitions": [SYSTEM_PERMISSIONS.TENANT_FEATURE_DEFINITIONS_VIEW],
  "/entitlements/tenant-feature-definitions/create": [
    SYSTEM_PERMISSIONS.TENANT_FEATURE_DEFINITIONS_CREATE,
  ],
  "/entitlements/tenant-feature-definitions/[id]": [
    SYSTEM_PERMISSIONS.TENANT_FEATURE_DEFINITIONS_VIEW,
  ],
  "/entitlements/tenant-feature-definitions/[id]/edit": [
    SYSTEM_PERMISSIONS.TENANT_FEATURE_DEFINITIONS_UPDATE,
  ],
  "/entitlements/user-subscriptions": [SYSTEM_PERMISSIONS.USER_SUBSCRIPTIONS_VIEW],
  "/my-subscription": [], // User self-service — any authenticated user in tenant context
  "/my-plan": [], // User self-service — tenant plan & quota details
  "/my-stripe-account": [SYSTEM_PERMISSIONS.TENANT_STRIPE_CONNECT_VIEW],

  // Communication & Integrations
  "/communication/message-composer": [SYSTEM_PERMISSIONS.EMAILS_VIEW],
  "/communication/notifications": [SYSTEM_PERMISSIONS.NOTIFICATIONS_VIEW],
  "/communication/templates": [SYSTEM_PERMISSIONS.MESSAGE_TEMPLATES_VIEW],
  "/communication/templates/new": [SYSTEM_PERMISSIONS.MESSAGE_TEMPLATES_CREATE],
  "/communication/templates/[id]/edit": [SYSTEM_PERMISSIONS.MESSAGE_TEMPLATES_UPDATE],
  "/integrations/webhooks": [SYSTEM_PERMISSIONS.WEBHOOKS_VIEW],
  "/integrations/webhooks/[id]": [SYSTEM_PERMISSIONS.WEBHOOKS_VIEW],
  "/integrations/apikeys": [SYSTEM_PERMISSIONS.API_KEYS_VIEW],
  "/media": [SYSTEM_PERMISSIONS.MEDIA_VIEW],

  // Ecosystem
  "/recycle-bin": [SYSTEM_PERMISSIONS.RECYCLE_BIN_VIEW],

  // Stripe Connect
  "/entitlements/commissions": [SYSTEM_PERMISSIONS.COMMISSIONS_VIEW],
  "/entitlements/commission-ledger": [SYSTEM_PERMISSIONS.COMMISSIONS_VIEW],
  "/entitlements/commission-invoices": [SYSTEM_PERMISSIONS.COMMISSIONS_VIEW],

  // Platform Stripe Dashboard
  "/entitlements/platform-stripe": [SYSTEM_PERMISSIONS.PLATFORM_STRIPE_VIEW],

  // Revenue Analytics
  "/entitlements/analytics": [SYSTEM_PERMISSIONS.ANALYTICS_REVENUE_VIEW],

  // Tenant Payment Gateways (Self-Service)
  "/my-payment-methods": [SYSTEM_PERMISSIONS.TENANT_PAYMENT_GATEWAYS_VIEW],

  "/entitlements/onboarding/questions": [SYSTEM_PERMISSIONS.ONBOARDING_QUESTIONS_VIEW],
  "/entitlements/signup-content": [SYSTEM_PERMISSIONS.SIGNUP_CONTENT_VIEW],

  // Compliance Module
  "/compliance": [SYSTEM_PERMISSIONS.COMPLIANCE_DASHBOARD_VIEW],
  "/compliance/regulations": [SYSTEM_PERMISSIONS.COMPLIANCE_REGULATIONS_VIEW],
  "/compliance/dsr": [SYSTEM_PERMISSIONS.COMPLIANCE_DSR_VIEW],
  "/compliance/dsr/[id]": [SYSTEM_PERMISSIONS.COMPLIANCE_DSR_VIEW],
  "/compliance/consent": [SYSTEM_PERMISSIONS.COMPLIANCE_CONSENT_VIEW],
  "/compliance/retention": [SYSTEM_PERMISSIONS.COMPLIANCE_RETENTION_VIEW],
  "/compliance/data-inventory": [SYSTEM_PERMISSIONS.COMPLIANCE_DATA_INVENTORY_VIEW],
  "/compliance/reports": [SYSTEM_PERMISSIONS.COMPLIANCE_REPORTS_VIEW],
  "/compliance/reports/[id]": [SYSTEM_PERMISSIONS.COMPLIANCE_REPORTS_VIEW],

  // Plugins Module
  "/plugins/catalog": [SYSTEM_PERMISSIONS.PLUGINS_CATALOG_VIEW],
  "/plugins/installed": [SYSTEM_PERMISSIONS.PLUGINS_INSTALLED_VIEW],
  "/plugins/[installationId]": [SYSTEM_PERMISSIONS.PLUGINS_INSTALLED_VIEW],
  "/plugins/[installationId]/logs": [SYSTEM_PERMISSIONS.PLUGINS_EXECUTION_LOGS_VIEW],
  "/plugins/[installationId]/settings": [SYSTEM_PERMISSIONS.PLUGINS_INSTALLED_CONFIGURE],
  "/plugins/definitions": [SYSTEM_PERMISSIONS.PLUGINS_DEFINITION_VIEW],
  "/plugins/logs": [SYSTEM_PERMISSIONS.PLUGINS_EXECUTION_LOGS_VIEW],

  // Marketplace Module
  "/marketplace": [SYSTEM_PERMISSIONS.APP_LISTINGS_VIEW],
  "/marketplace/[id]": [SYSTEM_PERMISSIONS.APP_LISTINGS_VIEW],
  "/marketplace/categories": [SYSTEM_PERMISSIONS.APP_LISTINGS_VIEW],
  "/marketplace/submissions": [SYSTEM_PERMISSIONS.APP_SUBMISSIONS_VIEW],
  "/marketplace/developers": [SYSTEM_PERMISSIONS.DEVELOPER_PROFILES_VIEW],
  "/marketplace/reviews": [SYSTEM_PERMISSIONS.APP_REVIEWS_VIEW],
  "/marketplace/financials": [SYSTEM_PERMISSIONS.APP_PURCHASES_VIEW],
  // Marketplace Vendor (Tenant) Self-Service
  "/marketplace/my-profile": [SYSTEM_PERMISSIONS.DEVELOPER_PROFILES_VIEW],
  "/marketplace/my-submissions": [SYSTEM_PERMISSIONS.APP_SUBMISSIONS_VIEW],
  "/marketplace/my-earnings": [SYSTEM_PERMISSIONS.APP_PURCHASES_VIEW],

  // PartyKernel Module
  "/party-kernel": [SYSTEM_PERMISSIONS.PARTY_VIEW],

  // Party Feature
  "/party-kernel/parties": [SYSTEM_PERMISSIONS.PARTY_VIEW],
  "/party-kernel/parties/[id]": [SYSTEM_PERMISSIONS.PARTY_VIEW],

  // PartyPerson Feature
  "/party-kernel/party-people": [SYSTEM_PERMISSIONS.PARTY_PERSON_VIEW],

  // PartyOrganization Feature
  "/party-kernel/party-organizations": [SYSTEM_PERMISSIONS.PARTY_ORGANIZATION_VIEW],

  // PartyRole Feature
  "/party-kernel/party-roles": [SYSTEM_PERMISSIONS.PARTY_ROLE_VIEW],

  // PartyRelationship Feature
  "/party-kernel/party-relationships": [SYSTEM_PERMISSIONS.PARTY_RELATIONSHIP_VIEW],

  // ContactPoint Feature
  "/party-kernel/contact-points": [SYSTEM_PERMISSIONS.CONTACT_POINT_VIEW],

  // MergeCandidate Feature
  "/party-kernel/merge-candidates": [SYSTEM_PERMISSIONS.MERGE_CANDIDATE_VIEW],

  // Hrms Module (accepts hrms-overview.view or any HRMS leaf view permission; WorkManagement is sovereign)
  "/hrms": [
    `${SYSTEM_PERMISSIONS.HRMS_OVERVIEW_VIEW}|${SYSTEM_PERMISSIONS.STAFF_MEMBER_VIEW}|${SYSTEM_PERMISSIONS.EMPLOYMENT_RECORD_VIEW}|${SYSTEM_PERMISSIONS.STAFF_ASSIGNMENT_VIEW}|${SYSTEM_PERMISSIONS.STAFF_COMPETENCY_VIEW}|${SYSTEM_PERMISSIONS.QUALIFICATION_VIEW}|${SYSTEM_PERMISSIONS.CERTIFICATION_VIEW}|${SYSTEM_PERMISSIONS.STAFF_AVAILABILITY_VIEW}|${SYSTEM_PERMISSIONS.ATTENDANCE_RECORD_VIEW}|${SYSTEM_PERMISSIONS.SHIFT_TEMPLATE_VIEW}|${SYSTEM_PERMISSIONS.WORK_SCHEDULE_VIEW}|${SYSTEM_PERMISSIONS.LEAVE_REQUEST_VIEW}|${SYSTEM_PERMISSIONS.PAYROLL_VIEW}|${SYSTEM_PERMISSIONS.CANDIDATE_VIEW}|${SYSTEM_PERMISSIONS.JOB_GRADE_VIEW}|${SYSTEM_PERMISSIONS.JOB_DEFINITION_VIEW}|${SYSTEM_PERMISSIONS.HRMS_PROJECT_VIEW}|${SYSTEM_PERMISSIONS.DAILY_WAGE_VIEW}|${SYSTEM_PERMISSIONS.PROJECT_COST_VIEW}|${SYSTEM_PERMISSIONS.EMPLOYEE_ADVANCE_VIEW}|${SYSTEM_PERMISSIONS.STATUTORY_COMPLIANCE_VIEW}`,
  ],

  // StaffMember / Employees Feature
  "/hrms/staff-members": [SYSTEM_PERMISSIONS.STAFF_MEMBER_VIEW],
  "/hrms/employees": [SYSTEM_PERMISSIONS.STAFF_MEMBER_VIEW],
  "/hrms/employees/[id]": [SYSTEM_PERMISSIONS.STAFF_MEMBER_VIEW],

  // Job Grades & Definitions
  "/hrms/job-grades": [SYSTEM_PERMISSIONS.JOB_GRADE_VIEW],
  "/hrms/job-positions": [SYSTEM_PERMISSIONS.JOB_DEFINITION_VIEW],
  "/hrms/jobs": [SYSTEM_PERMISSIONS.JOB_DEFINITION_VIEW],

  // EmploymentRecord Feature
  "/hrms/employment-records": [SYSTEM_PERMISSIONS.EMPLOYMENT_RECORD_VIEW],

  // StaffAssignment Feature
  "/hrms/staff-assignments": [SYSTEM_PERMISSIONS.STAFF_ASSIGNMENT_VIEW],

  // StaffCompetency Feature
  "/hrms/staff-competencies": [SYSTEM_PERMISSIONS.STAFF_COMPETENCY_VIEW],

  // Qualification Feature
  "/hrms/qualifications": [SYSTEM_PERMISSIONS.QUALIFICATION_VIEW],

  // Certification Feature
  "/hrms/certifications": [SYSTEM_PERMISSIONS.CERTIFICATION_VIEW],

  // StaffAvailability Feature
  "/hrms/staff-availabilities": [SYSTEM_PERMISSIONS.STAFF_AVAILABILITY_VIEW],

  // Attendance & Scheduling Feature
  "/hrms/attendance": [SYSTEM_PERMISSIONS.ATTENDANCE_RECORD_VIEW],
  "/hrms/shift-templates": [SYSTEM_PERMISSIONS.SHIFT_TEMPLATE_VIEW],
  "/hrms/work-schedules": [SYSTEM_PERMISSIONS.WORK_SCHEDULE_VIEW],

  // Leave Management Feature
  "/hrms/leaves": [SYSTEM_PERMISSIONS.LEAVE_REQUEST_VIEW],

  // Payroll Feature
  "/hrms/payroll": [SYSTEM_PERMISSIONS.PAYROLL_VIEW],

  // Recruitment & Interviews
  "/hrms/recruitment": [SYSTEM_PERMISSIONS.CANDIDATE_VIEW],
  "/hrms/recruitment/[id]": [SYSTEM_PERMISSIONS.CANDIDATE_VIEW],

  // Contracting Industry Operations
  "/hrms/projects": [SYSTEM_PERMISSIONS.HRMS_PROJECT_VIEW],
  "/hrms/daily-wages": [SYSTEM_PERMISSIONS.DAILY_WAGE_VIEW],
  "/hrms/project-costs": [SYSTEM_PERMISSIONS.PROJECT_COST_VIEW],
  "/hrms/employee-operations": [
    `${SYSTEM_PERMISSIONS.EMPLOYEE_ADVANCE_VIEW}|${SYSTEM_PERMISSIONS.EMPLOYEE_PENALTY_VIEW}|${SYSTEM_PERMISSIONS.EMPLOYEE_CUSTODY_VIEW}`,
  ],
  "/hrms/statutory-compliance": [SYSTEM_PERMISSIONS.STATUTORY_COMPLIANCE_VIEW],

  // Venue Module Canonical Routes (aligned 1:1 with VenueMenuProvider Resource definitions)
  "/venue": [SYSTEM_PERMISSIONS.VENUE_DASHBOARD_VIEW],
  "/venue/resources": [SYSTEM_PERMISSIONS.SCHEDULABLE_RESOURCE_VIEW],
  "/venue/resources/[id]": [SYSTEM_PERMISSIONS.SCHEDULABLE_RESOURCE_VIEW],
  "/venue/money": [SYSTEM_PERMISSIONS.FINANCE_RECEIVABLES_VIEW],
  "/venue/reports": [SYSTEM_PERMISSIONS.VENUE_REPORTS_VIEW],
  "/venue/settings": [SYSTEM_PERMISSIONS.FACILITY_VIEW],

  // VenueProfile Feature

  // Site Feature (OrganizationCore cross-module under Venue workspace)
  "/organization/departments": [SYSTEM_PERMISSIONS.DEPARTMENT_VIEW],
  "/organization/teams": [SYSTEM_PERMISSIONS.TEAM_VIEW],

  // Facility Feature
  "/venue/facilities": [SYSTEM_PERMISSIONS.FACILITY_VIEW],

  // Facility Resource Profile Feature

  // SchedulableResource Feature

  // Availability Feature

  // Attention Center — individual signals are additionally filtered by their source permissions.
  "/venue/attention": [SYSTEM_PERMISSIONS.VENUE_ATTENTION_VIEW],

  // Sovereign CatalogPricing Module (aligned 1:1 with CatalogPricingMenuProvider)
  "/catalog-pricing": [SYSTEM_PERMISSIONS.CATALOG_PRICING_VIEW_COMMERCIALS],
  "/catalog-pricing/offerings": [SYSTEM_PERMISSIONS.CATALOG_PRICING_VIEW_COMMERCIALS],
  "/catalog-pricing/quotes": [SYSTEM_PERMISSIONS.CATALOG_PRICING_CALCULATE_QUOTE],

  // Sovereign Finance Module (aligned 1:1 with FinanceMenuProvider)
  "/finance": [SYSTEM_PERMISSIONS.FINANCE_RECEIVABLES_VIEW],
  "/finance/receivables": [SYSTEM_PERMISSIONS.FINANCE_RECEIVABLES_VIEW],
  "/finance/payments": [SYSTEM_PERMISSIONS.FINANCE_PAYMENTS_VIEW],

  // Venue commercial and money surfaces remain independently server-enforced.
  "/venue/pricing": [SYSTEM_PERMISSIONS.CATALOG_PRICING_VIEW_COMMERCIALS],
  "/venue/money/receivables": [SYSTEM_PERMISSIONS.FINANCE_RECEIVABLES_VIEW],
  "/venue/money/payments": [SYSTEM_PERMISSIONS.FINANCE_PAYMENTS_VIEW],

  // Booking Operator Workspace — confirmation is deliberately not a page
  // prerequisite so a delegated operator can search and create a hold.
  "/venue/bookings/new": [SYSTEM_PERMISSIONS.RESERVATION_CREATE],

  // Operations Calendar — action permissions are checked independently.
  "/venue/calendar": [SYSTEM_PERMISSIONS.RESERVATION_VIEW],
  "/venue/customers": [SYSTEM_PERMISSIONS.CUSTOMER_PARTY_VIEW],

  // Canonical operational detail — enrichment and action permissions are checked independently.
  "/venue/bookings/[reservationId]": [SYSTEM_PERMISSIONS.RESERVATION_VIEW],

  // Academy Module
  "/academy": [ACADEMY_PERMISSIONS.ACADEMY_OVERVIEW_VIEW],
  "/academy/seasons": [ACADEMY_PERMISSIONS.ACADEMY_PROGRAMS_VIEW],
  "/academy/programs": [ACADEMY_PERMISSIONS.ACADEMY_PROGRAMS_VIEW],
  "/academy/setup/sports": [ACADEMY_PERMISSIONS.ACADEMY_PROGRAMS_VIEW],
  "/academy/locations": [ACADEMY_PERMISSIONS.ACADEMY_LOCATIONS_VIEW],
  "/academy/offerings": [ACADEMY_PERMISSIONS.ACADEMY_OFFERINGS_VIEW],
  "/academy/athletes": [ACADEMY_PERMISSIONS.ACADEMY_ATHLETES_VIEW],
  "/academy/trials": [ACADEMY_PERMISSIONS.ACADEMY_TRIALS_VIEW],
  "/academy/enrollments": [ACADEMY_PERMISSIONS.ACADEMY_ENROLLMENTS_VIEW],
  "/academy/groups": [ACADEMY_PERMISSIONS.ACADEMY_GROUPS_VIEW],
  "/academy/groups/[id]": [ACADEMY_PERMISSIONS.ACADEMY_GROUPS_VIEW],
  "/academy/sessions": [ACADEMY_PERMISSIONS.ACADEMY_SESSIONS_VIEW],
  "/academy/sessions/[id]": [ACADEMY_PERMISSIONS.ACADEMY_SESSIONS_VIEW],
  "/academy/attendance": [ACADEMY_PERMISSIONS.ACADEMY_ATTENDANCE_VIEW],
  "/academy/attendance/[sessionId]": [ACADEMY_PERMISSIONS.ACADEMY_ATTENDANCE_VIEW],
  "/academy/fees-receivables": [ACADEMY_PERMISSIONS.ACADEMY_ENROLLMENTS_VIEW],
  "/academy/reports": [ACADEMY_PERMISSIONS.ACADEMY_OVERVIEW_VIEW],

  // Work Items Module
  "/work-items": [SYSTEM_PERMISSIONS.WORK_ITEM_VIEW],

  // Custom Fields Module
  "/custom-fields": [SYSTEM_PERMISSIONS.CUSTOM_FIELD_VIEW],
  // Value Types catalog (Wave 5 row 5.4) -- read-only reference page nested
  // under /custom-fields. Gated by the same permission as its parent: the
  // navigation store's hasRouteAccess() already grants it via prefix match
  // against the parent route (routeSlice.ts), but PAGE_PERMISSIONS matches
  // by exact path/segment-count only (no prefix), so it needs its own entry
  // here too -- without it, canAccessPage() would fall through to "no entry
  // = open to any authenticated user" instead of requiring CUSTOM_FIELD_VIEW.
  "/custom-fields/value-types": [SYSTEM_PERMISSIONS.CUSTOM_FIELD_VIEW],
  // Entity Types registry (Wave 5 row 5.5) -- read-only reference page nested
  // under /custom-fields, needing its own entry for the same exact-path
  // reason value-types does. Gated on the PARENT's permission, not a new one:
  // its only data source is GET /custom-fields/entity-types, which the
  // backend's CustomFieldsController gates on `custom-fields.view` -- so an
  // admin who can reach /custom-fields can already read exactly this list.
  "/custom-fields/entity-types": [SYSTEM_PERMISSIONS.CUSTOM_FIELD_VIEW],
  // Field Groups admin screen (Wave 5 row 5.2). Needs its OWN entry for the
  // same reason value-types does — PAGE_PERMISSIONS matches by exact path, not
  // by prefix, so without this the page would fall through to "no entry = open
  // to any authenticated user". Gated on the field-group view permission
  // rather than the parent's: the backend's FieldGroupsController requires
  // `custom-field-groups.view` on every read, so an admin holding only
  // `custom-fields.view` would reach an empty screen and a 403.
  "/custom-fields/field-groups": [SYSTEM_PERMISSIONS.FIELD_GROUP_VIEW],
  // Option Sets admin screen (P-4). Needs its OWN entry for the same exact-path
  // reason value-types does. Gated on the option-set view permission rather than
  // the parent's: the backend's OptionSetsController requires
  // `custom-field-option-sets.view` on every read, so an admin holding only
  // `custom-fields.view` would reach an empty screen and a 403. Only `.view` is
  // listed -- the five write permissions gate CONTROLS inside the screen, not
  // arrival at it, and requiring them here would hide the read-only reference
  // sets (ISO 3166 / ISO 4217 / BCP 47) from the auditors who need to read them.
  "/custom-fields/option-sets": [SYSTEM_PERMISSIONS.OPTION_SET_VIEW],
  // Key Management & Encryption Security (Custom Fields)
  "/custom-fields/security": [SYSTEM_PERMISSIONS.MANAGE_KEYS],

  // Analytics & Dashboard Events
  "/analytics/events": [SYSTEM_PERMISSIONS.ANALYTICS_EVENTS_VIEW],

  // Dynamic Integrations details
  "/integrations/apikeys/[id]": [SYSTEM_PERMISSIONS.API_KEYS_VIEW],

  // Billing & Entitlements Details
  "/entitlements/tenant-plans/[id]/edit": [SYSTEM_PERMISSIONS.TENANT_PLANS_UPDATE],
  "/entitlements/tenant-plans/create": [SYSTEM_PERMISSIONS.TENANT_PLANS_CREATE],
  "/entitlements/editions/create": [SYSTEM_PERMISSIONS.EDITIONS_CREATE],
  "/entitlements/editions/[id]/edit": [SYSTEM_PERMISSIONS.EDITIONS_UPDATE],
  "/entitlements/editions/[id]/overview": [SYSTEM_PERMISSIONS.EDITIONS_VIEW],
  "/entitlements/edition-categories": [SYSTEM_PERMISSIONS.EDITIONS_VIEW],
  "/entitlements/onboarding/rules": [SYSTEM_PERMISSIONS.ONBOARDING_RULES_VIEW],

  // CRM Module
  "/crm": [CRM_PERMISSIONS.OVERVIEW_READ],
  "/crm/leads": [CRM_PERMISSIONS.LEADS_READ],
  "/crm/leads/[id]": [CRM_PERMISSIONS.LEADS_READ],
  "/crm/opportunities": [CRM_PERMISSIONS.OPPORTUNITIES_READ],
  "/crm/opportunities/[id]": [CRM_PERMISSIONS.OPPORTUNITIES_READ],
  "/crm/pipelines": [CRM_PERMISSIONS.PIPELINES_READ],
  "/crm/accounts": [CRM_PERMISSIONS.ACCOUNTS_READ],
  "/crm/accounts/[id]": [CRM_PERMISSIONS.ACCOUNTS_READ],
  "/crm/contacts": [CRM_PERMISSIONS.CONTACTS_READ],
  "/crm/contacts/[id]": [CRM_PERMISSIONS.CONTACTS_READ],
  "/crm/activities": [CRM_PERMISSIONS.ACTIVITIES_READ],
  "/crm/reports": [CRM_PERMISSIONS.REPORTS_READ],
  "/crm/settings": [CRM_PERMISSIONS.SETTINGS_MANAGE],
  "/data-exchange": [DATA_TRANSFER_PERMISSIONS.JOBS_VIEW],
  "/data-exchange/jobs": [DATA_TRANSFER_PERMISSIONS.JOBS_VIEW],
  "/data-exchange/presets": [DATA_TRANSFER_PERMISSIONS.PRESETS_VIEW],

  // Public / Hub / Auth endpoints (explicit empty arrays so RouteGuard allows only declared non-privileged routes)
  "/academy/card/[token]": [],
  "/activate-workspace": [],
  "/authorize": [],
  "/bookings/guest": [],
  "/change-password": [],
  "/hub": [],
  "/hub/legacy": [],
  "/forgot-password": [],
  "/magic-link": [],
  "/privacy": [],
  "/reset-password": [],
  "/setup-account": [],
  "/signup": [],
  "/signup/complete": [],
  "/signup/finalize": [],
  "/sileo-playground": [],
  "/skeleton-poc": [],
  "/sso/callback": [],
  "/sso/continue": [],
  "/sso/saml/callback": [],
  "/terms": [],
  "/not-authorized": [],
  "/qr-approve": [],
};
