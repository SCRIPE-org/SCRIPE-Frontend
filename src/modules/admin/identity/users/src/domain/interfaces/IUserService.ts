/**
 * User Service Interface
 *
 * Defines the contract for User API operations.
 * Service returns UserModel (DTO), not domain entities.
 * Repository uses Mapper to convert to entities.
 *
 * @module users/domain
 */
import type {
  UserModel,
  UserRoleJson,
  CreateUserJson,
  UpdateUserJson,
  AssignRoleJson,
  ResetUserMfaJson,
  BulkUsersFilterJson,
  TransferUserJson,
  SyncRoleAssignmentJson,
} from "../types/UserTypes";

/**
 * User list query parameters
 */
export interface ServiceUserListParams {
  page: number;
  pageSize: number;
  search?: string;
  isActive?: boolean;
  sortBy?: string;
  sortDirection?: "asc" | "desc";
}

/**
 * Paginated result from service
 */
export interface UserListResult {
  items: UserModel[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

/**

 * User Service Interface
 */
export interface IUserService {
  /**
   * Get paginated list of admins based on user's data scope
   */
  getAll(params: ServiceUserListParams): Promise<UserListResult>;

  /**
   * Get admins for a specific tenant by tenant ID
   */
  getByTenantId(tenantId: string, params: ServiceUserListParams): Promise<UserListResult>;

  /**
   * Get admins belonging to current user's tenant
   */
  getCurrentTenantUsers(params: ServiceUserListParams): Promise<UserListResult>;

  /**
   * Get admin by ID
   */
  getById(id: string): Promise<UserModel>;

  /**
   * Create a new admin (with explicit tenantId)
   */
  create(json: CreateUserJson): Promise<{ id: string }>;

  /**
   * Create admin for current user's tenant (tenantId from token)
   */
  createInCurrentTenant(json: Omit<CreateUserJson, "tenantId">): Promise<{ id: string }>;

  /**
   * Update an existing admin
   */
  update(id: string, json: UpdateUserJson): Promise<void>;

  /**
   * Delete an admin (soft delete)
   */
  delete(id: string): Promise<void>;

  /**
   * Set admin active status
   */
  setActive(id: string, isActive: boolean): Promise<void>;

  /**
   * Assign a role to an admin
   */
  assignRole(userId: string, json: AssignRoleJson): Promise<void>;

  /**
   * Remove a role from an admin
   */
  removeRole(userId: string, roleId: string, tenantId?: string): Promise<void>;

  /**
   * Sync all roles for an admin (Nuke & Pave pattern).
   */
  /**
   * Sync all roles for an admin (Nuke & Pave pattern).
   */
  syncRoles(
    userId: string,
    assignments: SyncRoleAssignmentJson[],
    scopeTenantId?: string,
  ): Promise<void>;

  /**
   * Get all roles assigned to an admin
   */
  getRoles(userId: string): Promise<UserRoleJson[]>;

  /**
   * Dispatch a single-use password reset link email to the admin and revoke active sessions
   */
  resetPassword(id: string, reason?: string): Promise<void>;

  /**
   * Reset an admin's MFA factors (TOTP/backup codes, optionally passkeys) and force re-enrollment
   */
  resetMfa(id: string, json: ResetUserMfaJson): Promise<void>;

  /**
   * Change admin's own password
   */
  changePassword(id: string, currentPassword: string, newPassword: string): Promise<void>;

  /**
   * Bulk activate admins by IDs
   */
  bulkActivate(ids: string[]): Promise<number>;

  /**
   * Bulk deactivate admins by IDs
   */
  bulkDeactivate(ids: string[]): Promise<number>;

  /**
   * Bulk delete admins by IDs
   */
  bulkDelete(ids: string[]): Promise<number>;

  /**
   * Bulk activate all matching admins
   */
  bulkActivateAll(filter: BulkUsersFilterJson): Promise<number>;

  /**
   * Bulk deactivate all matching admins
   */
  bulkDeactivateAll(filter: BulkUsersFilterJson): Promise<number>;

  /**
   * Bulk delete all matching admins
   */
  bulkDeleteAll(filter: BulkUsersFilterJson): Promise<number>;

  /**
   * Transfer admin to another tenant
   */
  transfer(id: string, json: TransferUserJson): Promise<void>;

  /**
   * Transfer IsProtected flag from the current protected user to another
   */
  transferProtection(targetUserId: string): Promise<void>;

  /**
   * Resend the account setup email to an unactivated user
   */
  resendSetupEmail(userId: string): Promise<void>;
}
