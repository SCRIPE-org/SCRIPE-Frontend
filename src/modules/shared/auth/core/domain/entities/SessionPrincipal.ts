import type { PrincipalType } from "@core/common/principal-type";
import type { SessionProfile, SessionProfileData } from "@core/common/types/session-profile.types";
import type { UserRole } from "@core/common/types/permissions";

/** The verified sign-in profile. Operational User and CustomerAccount share display data only. */
export class SessionPrincipal implements SessionProfile {
  public readonly principalType: PrincipalType;
  public readonly id: string;
  public readonly username: string;
  public readonly firstName: string;
  public readonly lastName: string;
  public readonly phoneNumber: string;
  public readonly userTypeName: string;
  public readonly email?: string | null;
  public readonly profileImageUrl?: string | null;
  public readonly role?: string;
  public readonly roles?: UserRole[];
  public readonly permissions?: string[];
  public readonly isProtected: boolean;
  public readonly isOperationalUser: boolean;
  public readonly isSuperUser?: boolean;
  public readonly isTenantSuperUser?: boolean;
  public readonly isImpersonating?: boolean;
  public readonly impersonatorUserId?: string | null;
  public readonly impersonatorUsername?: string | null;
  public readonly impersonationExpiresAtUtc?: string | null;
  public readonly tenantId?: string | null;
  public readonly restrictedFields?: Record<string, string[]> | string[];

  constructor(data: SessionProfileData & { principalType: PrincipalType }) {
    this.id = data.id;
    this.username = data.username;
    this.firstName = data.firstName;
    this.lastName = data.lastName;
    this.phoneNumber = data.phoneNumber;
    this.userTypeName = data.userTypeName;
    this.email = data.email ?? null;
    this.profileImageUrl = data.profileImageUrl ?? null;
    this.role = data.role;
    this.roles = data.roles;
    this.permissions = data.permissions;
    this.isProtected = data.isProtected ?? false;
    this.principalType = data.principalType;
    this.isOperationalUser = data.principalType === "user";
    this.isSuperUser = data.isSuperUser;
    this.isTenantSuperUser = data.isTenantSuperUser;
    this.isImpersonating = data.isImpersonating;
    this.impersonatorUserId = data.impersonatorUserId ?? null;
    this.impersonatorUsername = data.impersonatorUsername ?? null;
    this.impersonationExpiresAtUtc = data.impersonationExpiresAtUtc ?? null;
    this.tenantId = data.tenantId ?? null;
    this.restrictedFields = data.restrictedFields;
  }

  /**
   * Get the signed-in account's full name
   */
  get fullName(): string {
    return `${this.firstName} ${this.lastName}`.trim();
  }

  /**
   * Get the signed-in account's display name (username or full name)
   */
  get displayName(): string {
    return this.fullName || this.username;
  }

  update(updates: Partial<SessionProfileData>): SessionPrincipal {
    return new SessionPrincipal({ ...this, ...updates, principalType: this.principalType });
  }
}
