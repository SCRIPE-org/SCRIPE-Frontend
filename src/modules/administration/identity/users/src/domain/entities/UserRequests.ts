/**
 * User Requests
 *
 * DTOs for user API operations.
 */

/**
 * Create user request (strictly email-invitation-only).
 * Creators never choose, see, or assign another operator's password;
 * the invitee establishes their own credentials via the single-use setup link.
 */
export interface CreateUserRequest {
  username: string;
  firstName?: string;
  lastName?: string;
  phoneNumber?: string;
  email: string;
  notes?: string;
  roleIds?: string[]; // Optional - at least one role OR group required
  userGroupIds?: string[]; // Optional - at least one role OR group required
  tenantId?: string;
}

/**
 * Update user request
 */
export interface UpdateUserRequest {
  firstName?: string;
  lastName?: string;
  phoneNumber?: string;
  email?: string;
  notes?: string;
  isActive?: boolean;
}

/**
 * Assign role to user request
 */
export interface AssignRoleRequest {
  roleId: string;
  tenantId?: string;
  inheritToChildren?: boolean;
  expiresAt?: string;
}

/**
 * Reset password request — dispatches a single-use email recovery link with an optional audit reason.
 */
export interface ResetPasswordRequest {
  reason?: string;
}

/**
 * Reset MFA request — disables TOTP/backup codes, optionally revokes passkeys, and forces re-enrollment.
 */
export interface ResetUserMfaRequest {
  reason?: string;
  revokePasskeys: boolean;
}

/**
 * Change password request
 */
export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

/**
 * Bulk users filter request
 */
export interface BulkUsersFilterRequest {
  search?: string;
  isActive?: boolean;
}

/**
 * Transfer user request
 */
export interface TransferUserRequest {
  targetTenantId: string | null; // Null for System (Super User)
  targetRoleId: string;
}

/**
 * Transfer protection request
 */
export interface TransferProtectionRequest {
  targetUserId: string;
}
