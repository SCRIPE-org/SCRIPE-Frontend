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
   * Get paginated list of users based on user's data scope
   */
  getAll(params: ServiceUserListParams): Promise<UserListResult>;

  /**
   * Get users for a specific tenant by tenant ID
   */
  getByTenantId(tenantId: string, params: ServiceUserListParams): Promise<UserListResult>;

  /**
   * Get users belonging to current user's tenant
   */
  getCurrentTenantUsers(params: ServiceUserListParams): Promise<UserListResult>;

  /**
   * Get user by ID
   */
  getById(id: string): Promise<UserModel>;

  /**
   * Create a new user (with explicit tenantId)
   */
  create(json: CreateUserJson): Promise<{ id: string }>;

  /**
   * Create user for current user's tenant (tenantId from token)
   */
  createInCurrentTenant(json: Omit<CreateUserJson, "tenantId">): Promise<{ id: string }>;

  /**
   * Update an existing user
   */
  update(id: string, json: UpdateUserJson): Promise<void>;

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
  assignRole(userId: string, json: AssignRoleJson): Promise<void>;

  /**
   * Remove a role from a user
   */
  removeRole(userId: string, roleId: string, tenantId?: string): Promise<void>;

  /**
   * Sync all roles for a user (Nuke & Pave pattern).
   */
  /**
   * Sync all roles for a user (Nuke & Pave pattern).
   */
  syncRoles(
    userId: string,
    assignments: SyncRoleAssignmentJson[],
    scopeTenantId?: string,
  ): Promise<void>;

  /**
   * Get all roles assigned to a user
   */
  getRoles(userId: string): Promise<UserRoleJson[]>;

  /**
   * Dispatch a single-use password reset link email to the user and revoke active sessions
   */
  resetPassword(id: string, reason?: string): Promise<void>;

  /**
   * Reset a user's MFA factors (TOTP/backup codes, optionally passkeys) and force re-enrollment
   */
  resetMfa(id: string, json: ResetUserMfaJson): Promise<void>;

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
  bulkActivateAll(filter: BulkUsersFilterJson): Promise<number>;

  /**
   * Bulk deactivate all matching users
   */
  bulkDeactivateAll(filter: BulkUsersFilterJson): Promise<number>;

  /**
   * Bulk delete all matching users
   */
  bulkDeleteAll(filter: BulkUsersFilterJson): Promise<number>;

  /**
   * Transfer user to another tenant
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
