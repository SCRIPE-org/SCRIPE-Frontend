/**
 * Role Requests
 *
 * DTOs for role API operations.
 */

/**
 * Create role request
 */
export interface CreateRoleRequest {
  nameEn: string;
  nameAr: string;
  code: string;
  descriptionEn?: string;
  descriptionAr?: string;
  tenantId?: string;
  priority?: number;
  permissionIds?: string[];
  defaultLandingTarget?: string | null;
  isLandingEnforced?: boolean;
}

/**
 * Update role request
 */
export interface UpdateRoleRequest {
  nameEn: string;
  nameAr: string;
  descriptionEn?: string;
  descriptionAr?: string;
  priority: number;
  isActive?: boolean;
  defaultLandingTarget?: string | null;
  isLandingEnforced?: boolean;
  rowVersion?: string | null;
}

/**
 * Assign permissions to role request
 */
export interface AssignPermissionsRequest {
  permissions: PermissionAssignment[];
}

/**
 * Permission assignment with optional scope
 */
export interface PermissionAssignment {
  permissionId: string;
  scopeOverride?: string | null;
  recordScope?: string | null;
  restrictedFields?: string[] | null;
}

/**
 * Delete role request
 * Supports admin transfer before deletion
 */
export interface DeleteRoleRequest {
  /** Role ID to transfer admins to before deletion */
  fallbackRoleId?: string;
}

/**
 * Clone role request
 * Creates a new role with the same permissions (filtered to cloner's permissions)
 */
export interface CloneRoleRequest {
  nameEn: string;
  nameAr: string;
  descriptionEn?: string;
  descriptionAr?: string;
}

/**
 * Curated Edition-gated enterprise role template metadata.
 */
export interface RoleTemplate {
  key: string;
  defaultCode: string;
  category: string;
  requiredFeatureName: string;
  nameEn: string;
  nameAr: string;
  descriptionEn: string;
  descriptionAr: string;
  readScopeSummary: string;
  writeScopeSummary: string;
  recommendedForEn: string;
  recommendedForAr: string;
  matchedPermissionCount: number;
}

/**
 * Payload for provisioning a tenant role from a curated enterprise template.
 */
export interface CreateRoleFromTemplateRequest {
  templateKey: string;
  nameEn?: string;
  nameAr?: string;
  code?: string;
  descriptionEn?: string;
  descriptionAr?: string;
  tenantId?: string;
  priority?: number;
}
