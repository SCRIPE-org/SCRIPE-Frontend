/**
 * User Domain Model
 *
 * Represents the core user entity in the domain layer.
 * This model is independent of external concerns and focuses
 * purely on user data and business logic.
 */

import type { UserRole } from "@core/common/types/permissions";
import type { CoreAuthUser } from "@core/common/types/auth-user.types";

export interface UserData {
  id: string;
  username: string;
  firstName: string;
  lastName: string;
  phoneNumber: string;
  userTypeName: string;
  email?: string | null;
  profileImageUrl?: string | null;
  role?: string;
  roles?: UserRole[];
  permissions?: string[];
  isProtected?: boolean;
  isOperationalUser?: boolean;
  isSuperUser?: boolean;
  isTenantSuperUser?: boolean;
  tenantId?: string | null;
  restrictedFields?: Record<string, string[]> | string[];
}

export class User implements CoreAuthUser {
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
  public readonly tenantId?: string | null;
  public readonly restrictedFields?: Record<string, string[]> | string[];

  constructor(data: UserData) {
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
    this.isOperationalUser = data.isOperationalUser === true;
    this.isSuperUser = data.isSuperUser;
    this.isTenantSuperUser = data.isTenantSuperUser;
    this.tenantId = data.tenantId ?? null;
    this.restrictedFields = data.restrictedFields;
  }

  /**
   * Get user's full name
   */
  get fullName(): string {
    return `${this.firstName} ${this.lastName}`.trim();
  }

  /**
   * Get user's display name (username or full name)
   */
  get displayName(): string {
    return this.fullName || this.username;
  }

  /**
   * Create a copy of the user with updated data
   */
  update(updates: Partial<UserData>): User {
    return new User({
      id: this.id,
      username: this.username,
      firstName: this.firstName,
      lastName: this.lastName,
      phoneNumber: this.phoneNumber,
      userTypeName: this.userTypeName,
      email: this.email,
      profileImageUrl: this.profileImageUrl,
      role: this.role,
      roles: this.roles,
      permissions: this.permissions,
      isProtected: this.isProtected,
      isOperationalUser: this.isOperationalUser,
      isSuperUser: this.isSuperUser,
      isTenantSuperUser: this.isTenantSuperUser,
      tenantId: this.tenantId,
      restrictedFields: this.restrictedFields,
      ...updates,
    });
  }
}
