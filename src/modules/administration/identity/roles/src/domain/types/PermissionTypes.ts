/**
 * Permission Types — Domain Layer (Roles Module)
 *
 * Shared types for permission assignments and scoping.
 * Single source of truth — data/models re-exports from here.
 *
 * @module roles/domain
 */

// ── Permission Assignment ────────────────────────────────

/**
 * Interface defining property specifications, keys types, and structural contract rules for permission assignment json.
 */
export interface PermissionAssignmentJson {
  permissionId: string;
  scopeOverride?: string | null;
  recordScope?: string | null;
  restrictedFields?: string[] | null;
}

// ── Intra-Tenant Record Scopes (Bound Grant Axis 2) ──────

/** Canonical intra-tenant record access scopes (matching backend `RecordScopeNames`). */
export const RecordScopes = {
  Default: "default",
  Own: "own",
  Unassigned: "unassigned",
  Team: "team",
  ManagedTeams: "managed_teams",
  DirectReports: "direct_reports",
  ReportingTree: "reporting_tree",
  Branch: "branch",
  Department: "department",
  OperationalUnit: "operational_unit",
  PipelineAll: "pipeline_all",
  TenantAll: "tenant_all",
} as const;

/** Type union of canonical intra-tenant record access scopes. */
export type RecordScopeType = (typeof RecordScopes)[keyof typeof RecordScopes];

// ── Permission Scopes ────────────────────────────────────

/**
 * Exported constant defining parameters and fields for permission scopes configurations.
 */
export const PermissionScopes = {
  /** No override - uses permission's default scope */
  Default: "default",
  /** Only own records (CreatedBy == CurrentUserId) */
  Own: "own",
  /** All records in own tenant */
  OwnTenant: "own_tenant",
  /** All records in own tenant + child tenants */
  Hierarchy: "hierarchy",
  /** All records in all tenants */
  AllTenants: "all_tenants",
} as const;

/**
 * Exported type defining parameters and fields for permission scope type configurations.
 */
export type PermissionScopeType = (typeof PermissionScopes)[keyof typeof PermissionScopes];
