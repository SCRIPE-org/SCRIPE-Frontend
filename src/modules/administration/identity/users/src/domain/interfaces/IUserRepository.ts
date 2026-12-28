import type { User } from "../entities/User";
import type {
  CreateUserRequest,
  UpdateUserRequest,
  AssignRoleRequest,
  ResetUserMfaRequest,
  BulkUsersFilterRequest,
  TransferUserRequest,
  TransferProtectionRequest,
} from "../entities/UserRequests";
import type { PagedResult } from "@modules/identity/core/domain/types";

/**
 * User list query parameters
 */
export interface UserListParams {
  page: number;
  pageSize: number;
  search?: string;
  isActive?: boolean;
  sortBy?: string;
  sortDirection?: "asc" | "desc";
}

/**
 * Role assignment for sync operation
 */
export interface SyncRoleAssignment {
  roleId: string;
  tenantId?: string;
  inheritToChildren?: boolean;
}

/**
 * User repository interface
 */
export interface IUserRepository {
  /**
   * Get paginated list of users based on user's data scope
   */
  getAll(params: UserListParams): Promise<PagedResult<User>>;

  /**
   * Get users for a specific tenant by tenant ID
   */
  getByTenantId(tenantId: string, params: UserListParams): Promise<PagedResult<User>>;

  /**
   * Get users belonging to current user's tenant
   */
  getCurrentTenantUsers(params: UserListParams): Promise<PagedResult<User>>;

  /**
   * Get user by ID
   */
  getById(id: string): Promise<User>;

  /**
   * Create a new user (with explicit tenantId)
   */
  create(request: CreateUserRequest): Promise<string>;

  /**
   * Create user for current user's tenant (tenantId from token)
   */
  createInCurrentTenant(request: Omit<CreateUserRequest, "tenantId">): Promise<string>;

  /**
   * Update an existing user
   */
  update(id: string, request: UpdateUserRequest): Promise<void>;

  /**
   * Delete a user (soft delete)
   */
  delete(id: string): Promise<void>;

  /**
   * Set user active status
   */
  setActive(id: string, isActive: boolean): Promise<void>;

  /**
   * Assign a role to a user
   */
  assignRole(userId: string, request: AssignRoleRequest): Promise<void>;

  /**
   * Remove a role from a user
   */
  removeRole(userId: string, roleId: string, tenantId?: string): Promise<void>;

  /**
   * Sync roles (Nuke & Pave)
   * @param userId User ID
   * @param assignments List of role assignments
   * @param scopeTenantId Optional scope to restrict the sync (e.g. only sync roles for a specific tenant)
   */
  syncRoles(
    userId: string,
    assignments: SyncRoleAssignment[],
    scopeTenantId?: string,
  ): Promise<void>;

  /**
   * Get all roles assigned to a user
   */
  getRoles(userId: string): Promise<import("../entities/User").UserRoleData[]>;

  /**
   * Dispatch a single-use password reset link email to the user and revoke active sessions
   */
  resetPassword(id: string, reason?: string): Promise<void>;

  /**
   * Reset a user's MFA factors (TOTP/backup codes, optionally passkeys) and force re-enrollment
   */
  resetMfa(id: string, request: ResetUserMfaRequest): Promise<void>;

  /**
   * Change user's own password
   */
  changePassword(id: string, currentPassword: string, newPassword: string): Promise<void>;

  /**
   * Bulk activate users by IDs
   */
  bulkActivate(ids: string[]): Promise<number>;

  /**
   * Bulk deactivate users by IDs
   */
  bulkDeactivate(ids: string[]): Promise<number>;

  /**
   * Bulk delete users by IDs
   */
  bulkDelete(ids: string[]): Promise<number>;

  /**
   * Bulk activate all matching users
   */
  bulkActivateAll(filter: BulkUsersFilterRequest): Promise<number>;

  /**
   * Bulk deactivate all matching users
   */
  bulkDeactivateAll(filter: BulkUsersFilterRequest): Promise<number>;

  /**
   * Bulk delete all matching users
   */
  bulkDeleteAll(filter: BulkUsersFilterRequest): Promise<number>;

  /**
   * Transfer user to another tenant
   */
  transfer(id: string, request: TransferUserRequest): Promise<void>;

  /**
   * Transfer IsProtected flag from the current protected user to another
   */
  transferProtection(request: TransferProtectionRequest): Promise<void>;

  /**
   * Resend the account setup email to an unactivated user
   */
  resendSetupEmail(userId: string): Promise<void>;
}
