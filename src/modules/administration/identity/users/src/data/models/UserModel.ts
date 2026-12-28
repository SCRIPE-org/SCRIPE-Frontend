// FILE-EXCEPTION: file length
/**
 * User Model (DTO)
 *
 * Represents the API data transfer object for User.
 * Used by UserService for API communication.
 * Mapper converts between UserModel &lt;-&gt; User Entity.
 *
 * @module users/data
 */

/**
 * User role assignment JSON from API
 */
export interface UserRoleJson {
  roleId: string;
  roleNameEn: string;
  roleNameAr: string;
  roleCode: string;
  tenantId?: string;
  tenantName?: string;
  expiresAt?: string;
  inheritToChildren?: boolean;
}

/**
 * User JSON shape from API (list response)
 */
export interface UserJson {
  id: string;
  username: string;
  firstName?: string;
  lastName?: string;
  phoneNumber?: string;
  email?: string;
  isActive: boolean;
  lastLoginAt?: string;
  notes?: string;
  createdAt: string;
  /** Full role data (from details API) */
  roles?: UserRoleJson[];
  /** Simple role names (from list API) */
  roleNamesEn?: string[];
  roleNamesAr?: string[];
  /** The tenant this user belongs to */
  tenantId?: string;
  tenantName?: string;
  /** Whether this user is a super/system user */
  isSuperUser?: boolean;
  /** Server-computed: whether this user can be modified */
  canModify?: boolean;
  /** Effective permissions calculated by backend */
  permissions?: string[];
  /** Group names from user groups */
  groupNamesEn?: string[];
  groupNamesAr?: string[];
  /** Whether this user has activated their account */
  isAccountActivated?: boolean;
  /** Whether this user must change password on next login */
  mustChangePassword?: boolean;
  /** Whether this user is a protected super user */
  isProtected?: boolean;
}

/**
 * Paginated user list response from API
 */
export interface UserListResponseJson {
  items: UserJson[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

/**
 * Create user request JSON
 */
export interface CreateUserJson {
  username: string;
  firstName?: string;
  lastName?: string;
  phoneNumber?: string;
  email: string;
  notes?: string;
  tenantId?: string;
  roleIds?: string[];
  userGroupIds?: string[];
}

/**
 * Reset password request JSON
 */
export interface ResetPasswordJson {
  reason?: string;
}

/**
 * Reset MFA request JSON
 */
export interface ResetUserMfaJson {
  reason?: string;
  revokePasskeys: boolean;
}

/**
 * Update user request JSON
 */
export interface UpdateUserJson {
  firstName?: string;
  lastName?: string;
  phoneNumber?: string;
  email?: string;
  notes?: string;
  isActive?: boolean;
}

/**
 * Assign role request JSON
 */
export interface AssignRoleJson {
  roleId: string;
  tenantId?: string;
  expiresAt?: string;
  inheritToChildren?: boolean;
}

/**
 * Bulk filter request JSON
 */
export interface BulkUsersFilterJson {
  tenantId?: string;
  search?: string;
  isActive?: boolean;
}

/**
 * Transfer user model
 */
export interface TransferUserJson {
  targetTenantId: string | null;
  targetRoleId: string;
}

/**
 * Role assignment for sync operation
 */
export interface SyncRoleAssignmentJson {
  roleId: string;
  tenantId?: string;
  inheritToChildren?: boolean;
}

/**
 * User Model class
 *
 * Wraps API JSON with fromJson/toJson methods.
 */
export class UserModel {
  constructor(
    public readonly id: string,
    public readonly username: string,
    public readonly isActive: boolean,
    public readonly createdAt: string,
    public readonly firstName?: string,
    public readonly lastName?: string,
    public readonly phoneNumber?: string,
    public readonly email?: string,
    public readonly lastLoginAt?: string,
    public readonly notes?: string,
    public readonly roles?: UserRoleJson[],
    public readonly roleNamesEn?: string[],
    public readonly roleNamesAr?: string[],
    public readonly tenantId?: string,
    public readonly tenantName?: string,
    public readonly isSuperUser?: boolean,
    public readonly canModify?: boolean,
    public readonly permissions?: string[],
    public readonly groupNamesEn?: string[],
    public readonly groupNamesAr?: string[],
    public readonly isAccountActivated?: boolean,
    public readonly mustChangePassword?: boolean,
    public readonly isProtected?: boolean,
  ) {}

  /**
   * Create UserModel from API JSON
   */
  static fromJson(json: UserJson): UserModel {
    return new UserModel(
      json.id,
      json.username,
      json.isActive,
      json.createdAt,
      json.firstName,
      json.lastName,
      json.phoneNumber,
      json.email,
      json.lastLoginAt,
      json.notes,
      json.roles,
      json.roleNamesEn,
      json.roleNamesAr,
      json.tenantId,
      json.tenantName,
      json.isSuperUser,
      json.canModify,
      json.permissions,
      json.groupNamesEn,
      json.groupNamesAr,
      json.isAccountActivated,
      json.mustChangePassword,
      json.isProtected,
    );
  }

  /**
   * Convert UserModel to API JSON
   */
  toJson(): UserJson {
    return {
      id: this.id,
      username: this.username,
      isActive: this.isActive,
      createdAt: this.createdAt,
      firstName: this.firstName,
      lastName: this.lastName,
      phoneNumber: this.phoneNumber,
      email: this.email,
      lastLoginAt: this.lastLoginAt,
      notes: this.notes,
      roles: this.roles,
      roleNamesEn: this.roleNamesEn,
      roleNamesAr: this.roleNamesAr,
      tenantId: this.tenantId,
      tenantName: this.tenantName,
      isSuperUser: this.isSuperUser,
      canModify: this.canModify,
      permissions: this.permissions,
      groupNamesEn: this.groupNamesEn,
      groupNamesAr: this.groupNamesAr,
      isAccountActivated: this.isAccountActivated,
      mustChangePassword: this.mustChangePassword,
      isProtected: this.isProtected,
    };
  }

  /**
   * Get display name (firstName lastName or username)
   */
  get displayName(): string {
    const name = `${this.firstName ?? ""} ${this.lastName ?? ""}`.trim();
    return name || this.username;
  }
}

/**
 * Create user request model
 *
 * Maps CreateUserRequest (domain) → CreateUserJson (API).
 * Used by UserMapper.toCreateModel().
 */
export class CreateUserModel {
  constructor(
    public readonly username: string,
    public readonly email: string,
    public readonly firstName?: string,
    public readonly lastName?: string,
    public readonly phoneNumber?: string,
    public readonly notes?: string,
    public readonly tenantId?: string,
    public readonly roleIds?: string[],
    public readonly userGroupIds?: string[],
  ) {}

  toJson(): CreateUserJson {
    return {
      username: this.username,
      firstName: this.firstName,
      lastName: this.lastName,
      phoneNumber: this.phoneNumber,
      email: this.email,
      notes: this.notes,
      tenantId: this.tenantId,
      roleIds: this.roleIds,
      userGroupIds: this.userGroupIds,
    };
  }
}

/**
 * Update user request model
 *
 * Maps UpdateUserRequest (domain) → UpdateUserJson (API).
 * Used by UserMapper.toUpdateModel().
 */
export class UpdateUserModel {
  constructor(
    public readonly firstName?: string,
    public readonly lastName?: string,
    public readonly phoneNumber?: string,
    public readonly email?: string,
    public readonly notes?: string,
    public readonly isActive?: boolean,
  ) {}

  toJson(): UpdateUserJson {
    return {
      firstName: this.firstName,
      lastName: this.lastName,
      phoneNumber: this.phoneNumber,
      email: this.email,
      notes: this.notes,
      isActive: this.isActive,
    };
  }
}
