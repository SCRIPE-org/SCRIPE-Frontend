import type { PrincipalType } from "../principal-type";
import type { UserRole } from "./permissions";

/**
 * Core-level authenticated session payload contract (`FE-039` dependency inversion).
 * Implemented by `@modules/auth`'s `SessionPrincipal` entity so `@core/store/useAppStore` and core hooks
 * stay decoupled from module-specific entity classes.
 */
export interface SessionProfileData {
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
  isSuperUser?: boolean;
  isTenantSuperUser?: boolean;
  isImpersonating?: boolean;
  impersonatorUserId?: string | null;
  impersonatorUsername?: string | null;
  impersonationExpiresAtUtc?: string | null;
  tenantId?: string | null;
  /** Entity-level field restrictions (`{ "Resource": ["fieldName"] }`) or legacy flat list. */
  restrictedFields?: Record<string, string[]> | string[];
}

/**
 * Core-level authenticated session interface consumed across `@core/store` and shell UI.
 */
export interface SessionProfile extends SessionProfileData {
  readonly principalType: PrincipalType;
  readonly id: string;
  readonly username: string;
  readonly firstName: string;
  readonly lastName: string;
  readonly phoneNumber: string;
  readonly userTypeName: string;
  readonly email?: string | null;
  readonly profileImageUrl?: string | null;
  readonly role?: string;
  readonly roles?: UserRole[];
  readonly permissions?: string[];
  readonly isProtected?: boolean;
  readonly isSuperUser?: boolean;
  readonly isTenantSuperUser?: boolean;
  readonly isImpersonating?: boolean;
  readonly impersonatorUserId?: string | null;
  readonly impersonatorUsername?: string | null;
  readonly impersonationExpiresAtUtc?: string | null;
  readonly tenantId?: string | null;
  readonly restrictedFields?: Record<string, string[]> | string[];
  readonly fullName: string;
  readonly displayName: string;
  readonly isOperationalUser: boolean;
  /** Returns a shallow-updated user instance/copy (may be undefined on raw persisted objects before rehydration). */
  update?: (updates: Partial<SessionProfileData>) => SessionProfile;
}
