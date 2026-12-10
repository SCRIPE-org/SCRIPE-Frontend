/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Role Repository Interface
 *
 * Defines the contract for role data operations.
 */
import type { Role } from "../entities/Role";
import type { Permission, PermissionModuleGroup } from "@modules/identity/core";
import type {
  CreateRoleRequest,
  UpdateRoleRequest,
  AssignPermissionsRequest,
  DeleteRoleRequest,
  CloneRoleRequest,
  RoleTemplate,
  CreateRoleFromTemplateRequest,
} from "../entities/RoleRequests";
import type {
  RoleWorkspaceEntryPolicy,
  UpsertRoleWorkspaceEntryInput,
} from "../entities/RoleWorkspaceEntryPolicy";
import type { PagedResult } from "@modules/identity/core/domain/types";

/**
 * Role list query parameters
 */
export interface RoleListParams {
  page: number;
  pageSize: number;
  search?: string;
  tenantId?: string;
  strict?: boolean;
  sortBy?: string;
  sortDirection?: "asc" | "desc";
}

/**
 * Interface defining property specifications, keys types, and structural contract rules for current tenant role list params.
 */
export interface CurrentTenantRoleListParams {
  page: number;
  pageSize: number;
  search?: string;
  sortBy?: string;
  sortDirection?: "asc" | "desc";
}

/**
 * Role repository interface
 */
export interface IRoleRepository {
  /**
   * Get paginated list of roles
   */
  getAll(params: RoleListParams): Promise<PagedResult<Role>>;

  /**
   * Get paginated list of roles belonging to current user's tenant
   */
  getCurrentTenantRoles(params: CurrentTenantRoleListParams): Promise<PagedResult<Role>>;

  /**
   * Get role by ID
   */
  getById(id: string): Promise<Role>;

  /**
   * Create a new role
   */
  create(request: CreateRoleRequest): Promise<string>;

  /**
   * Create a role for the current user's tenant (tenantId from JWT)
   */
  createInCurrentTenant(request: Omit<CreateRoleRequest, "tenantId">): Promise<string>;

  /**
   * Update an existing role
   */
  update(id: string, request: UpdateRoleRequest): Promise<void>;

  /**
   * Delete a role (soft delete)
   * @param options - Optional fallback role for admin transfer
   */
  delete(id: string, options?: DeleteRoleRequest): Promise<void>;

  /**
   * Assign permissions to a role (replaces all permissions)
   */
  assignPermissions(roleId: string, request: AssignPermissionsRequest): Promise<void>;

  /**
   * Remove a single permission from a role
   */
  removePermission(roleId: string, permissionId: string): Promise<void>;

  /**
   * Get permissions assigned to a role
   */
  getRolePermissions(roleId: string): Promise<any[]>;

  /**
   * Get available permissions for role assignment in current user's tenant
   */
  getCurrentTenantAvailablePermissions(category?: string): Promise<Permission[]>;

  /**
   * Get available permissions grouped by Module → Category (backend-driven).
   * Used by Role Detail page permission tree — zero client-side grouping.
   */
  getCurrentTenantAvailablePermissionsGrouped(search?: string): Promise<PermissionModuleGroup[]>;

  /**
   * Get available permissions for a specific tenant (for role permissions dialog)
   * Falls back to creation-permissions if tenant has no assigned permissions
   */
  getTenantAvailablePermissions(tenantId: string): Promise<Permission[]>;

  /**
   * Get available permissions for a specific tenant grouped by Module → Category.
   * Backend-pre-grouped — no client-side reduce/useMemo needed.
   * Used by RolePermissionsDialog (permission tree).
   */
  getTenantAvailablePermissionsGrouped(
    tenantId: string,
    search?: string,
  ): Promise<PermissionModuleGroup[]>;

  /**
   * Get count of admins assigned to this role
   */
  getAdminCount(roleId: string): Promise<number>;

  /**
   * Clone a role (copies permissions filtered to cloner's own permissions)
   */
  clone(roleId: string, request: CloneRoleRequest): Promise<string>;
  bulkDelete(ids: string[]): Promise<number>;

  /**
   * Fetch sparse per-workspace start-page rules configured for a role.
   */
  getRoleWorkspaceEntries(roleId: string): Promise<RoleWorkspaceEntryPolicy[]>;

  /**
   * Replace all per-workspace start-page rules for a role (`[]` clears all rules).
   */
  upsertRoleWorkspaceEntries(
    roleId: string,
    policies: UpsertRoleWorkspaceEntryInput[],
    rowVersion?: string | null,
  ): Promise<RoleWorkspaceEntryPolicy[]>;

  /**
   * Remove one workspace start-page rule from a role.
   */
  deleteRoleWorkspaceEntry(roleId: string, workspaceKey: string): Promise<void>;

  /**
   * List Edition-gated curated enterprise role templates available to the caller's tenant.
   */
  getTemplates?(category?: string): Promise<RoleTemplate[]>;

  /**
   * Provision a tenant-scoped role from a curated enterprise template.
   */
  createFromTemplate?(request: CreateRoleFromTemplateRequest): Promise<string>;
}
