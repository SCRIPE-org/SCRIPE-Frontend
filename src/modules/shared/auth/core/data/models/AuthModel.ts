/**
 * Auth Model (DTO)
 *
 * Represents the raw API request/response for authentication.
 * Contains static methods for JSON serialization/deserialization.
 *
 * Refresh tokens are managed exclusively by httpOnly cookies —
 * they are stripped from API responses by the backend CookieAuthMiddleware
 * and are never present in the frontend data layer.
 *
 * Clean Architecture:
 * - API Response → Model.fromJson() → Model
 * - Model → Mapper → Entity (used in app)
 * - Entity → Mapper → Model.toJson() → API Request
 *
 * @module auth/data
 */

// ===== JSON Shapes (API contracts) =====

export interface LoginRequestJson {
  identifier: string;
  password: string;
  tenantId?: string;
  deviceInfo?: string;
  staySignedIn?: boolean;
  /** Signals explicit platform user workspace selection — prevents discovery loop */
  isPlatformUser?: boolean;
  /** Explicit break-glass emergency local login flag for eligible workspace owners under SsoOnly */
  breakGlass?: boolean;
}

/** Self profile returned by GET /customer-accounts/current. No operational grants. */
export interface CustomerAccountProfileJson {
  id: string;
  tenantId: string;
  username: string;
  firstName?: string | null;
  lastName?: string | null;
  phoneNumber?: string | null;
  email?: string | null;
  imageUrl?: string | null;
  isActive: boolean;
  isEmailVerified: boolean;
  isPhoneVerified: boolean;
}

export interface UserProfileJson {
  id: string;
  username: string;
  firstName?: string | null;
  lastName?: string | null;
  phoneNumber?: string | null;
  email?: string | null;
  profileImageUrl?: string | null;
  isActive: boolean;
  lastLoginAt?: string | null;
  createdAt: string;
  modifiedAt?: string | null;
  notes?: string | null;
  roles: {
    roleId: string;
    roleNameEn: string;
    roleNameAr: string;
    roleCode: string;
    tenantId?: string | null;
    tenantName?: string | null;
    inheritToChildren?: boolean;
    expiresAt?: string | null;
    isTenantSuperUser?: boolean;
    priority?: number;
  }[];
  permissions: string[];
  tenantId?: string | null;
  tenantName?: string | null;
  isSuperUser: boolean;
  isTenantSuperUser?: boolean;
  isImpersonating?: boolean;
  impersonatorUserId?: string | null;
  impersonatorUsername?: string | null;
  impersonationExpiresAtUtc?: string | null;
  isProtected: boolean;
  isAccountActivated: boolean;
  mustChangePassword: boolean;
  requireMfaEnrollment?: boolean;
  isTwoFactorEnabled?: boolean;
  backupCodesRemaining?: number | null;
  isPasswordExpired?: boolean;
  daysUntilPasswordExpiry?: number | null;
  passwordLastChanged?: string | null;
  restrictedFields?: Record<string, string[]> | null;
}

export interface WorkspaceChoiceJson {
  tenantId: string;
  tenantCode: string;
  tenantName: string;
  logoUrl: string | null;
  isPlatformUser: boolean;
  isActivated: boolean;
  isDisabled?: boolean;
  disabledReason?: string | null;
  /** True = password matched this workspace; false = wrong password */
  isPasswordVerified?: boolean;
  /** True = account locked out */
  isLocked?: boolean;
  /** UTC ISO string — when lockout expires */
  lockedUntil?: string | null;
}

export interface LoginResponseJson {
  success?: boolean;
  accessToken: string;
  requires2FA?: boolean;
  twoFactorPendingToken?: string | null;
  staySignedIn?: boolean;
  requiresWorkspaceSelection?: boolean;
  availableWorkspaces?: WorkspaceChoiceJson[] | null;
  mustChangePassword?: boolean;
  requireMfaEnrollment?: boolean;
  subscriptionStatus?: string | null;
  gracePhase?: string | null;
  editionName?: string | null;
  userProfile?: UserProfileJson | null;
  /** Backend-authoritative redirect path: "/" for dashboard, "/hub" for workspace picker */
  defaultRedirectPath?: string | null;
  /** Last active workspace key for seamless re-entry */
  lastWorkspaceKey?: string | null;
}

// ===== Model Classes =====

/**
 * Login Request Model
 */
export class LoginRequestModel {
  constructor(
    public readonly identifier: string,
    public readonly password: string,
    public readonly tenantId?: string,
    public readonly deviceInfo?: string,
    public readonly isPlatformUser: boolean = false,
    public readonly staySignedIn: boolean = false,
    public readonly breakGlass: boolean = false,
  ) {}

  static fromJson(json: LoginRequestJson): LoginRequestModel {
    return new LoginRequestModel(
      json.identifier,
      json.password,
      json.tenantId,
      json.deviceInfo,
      json.isPlatformUser ?? false,
      json.staySignedIn ?? false,
      json.breakGlass ?? false,
    );
  }

  toJson(): LoginRequestJson {
    return {
      identifier: this.identifier,
      password: this.password,
      tenantId: this.tenantId,
      deviceInfo: this.deviceInfo,
      staySignedIn: this.staySignedIn || undefined,
      isPlatformUser: this.isPlatformUser || undefined, // omit when false to keep payload lean
      breakGlass: this.breakGlass || undefined,
    };
  }
}

/**
 * Login Response Model
 */
export class LoginResponseModel {
  constructor(
    public readonly accessToken: string,
    public readonly success: boolean = true,
    public readonly requires2FA: boolean = false,
    public readonly requiresWorkspaceSelection: boolean = false,
    public readonly availableWorkspaces: WorkspaceChoiceJson[] | null = null,
    public readonly mustChangePassword: boolean = false,
    public readonly subscriptionStatus: string | null = null,
    public readonly gracePhase: string | null = null,
    public readonly editionName: string | null = null,
    public readonly userProfile: UserProfileJson | null = null,
    public readonly defaultRedirectPath: string = "/",
    public readonly lastWorkspaceKey: string | null = null,
    public readonly twoFactorPendingToken: string | null = null,
    public readonly staySignedIn: boolean = false,
    public readonly requireMfaEnrollment: boolean = false,
  ) {}

  static fromJson(json: LoginResponseJson): LoginResponseModel {
    return new LoginResponseModel(
      json.accessToken ?? "",
      json.success ?? true,
      json.requires2FA ?? false,
      json.requiresWorkspaceSelection ?? false,
      json.availableWorkspaces ?? null,
      json.mustChangePassword ?? false,
      json.subscriptionStatus ?? null,
      json.gracePhase ?? null,
      json.editionName ?? null,
      json.userProfile ?? null,
      json.defaultRedirectPath ?? "/",
      json.lastWorkspaceKey ?? null,
      json.twoFactorPendingToken ?? null,
      json.staySignedIn ?? false,
      json.requireMfaEnrollment ?? false,
    );
  }

  toJson(): LoginResponseJson {
    return {
      success: this.success,
      accessToken: this.accessToken,
      requires2FA: this.requires2FA,
      twoFactorPendingToken: this.twoFactorPendingToken,
      staySignedIn: this.staySignedIn,
      requiresWorkspaceSelection: this.requiresWorkspaceSelection,
      availableWorkspaces: this.availableWorkspaces,
      mustChangePassword: this.mustChangePassword,
      requireMfaEnrollment: this.requireMfaEnrollment,
      subscriptionStatus: this.subscriptionStatus,
      gracePhase: this.gracePhase,
      editionName: this.editionName,
      userProfile: this.userProfile,
    };
  }

  get isSuccessful(): boolean {
    return this.success && !!this.accessToken;
  }
}
