import type { AdminRole } from "./permissions";

/**
 * Core-level authenticated user payload contract (`FE-039` dependency inversion).
 * Implemented by `@modules/auth`'s `User` entity so `@core/store/useAppStore` and core hooks
 * stay decoupled from module-specific entity classes.
 */
export interface CoreAuthUserData {
  id: string;
  username: string;
  firstName: string;
  lastName: string;
  phoneNumber: string;
  adminTypeName: string;
  email?: string | null;
  profileImageUrl?: string | null;
  role?: string;
  roles?: AdminRole[];
  permissions?: string[];
  isProtected?: boolean;
  isSuperAdmin?: boolean;
  isTenantSuperAdmin?: boolean;
  tenantId?: string | null;
  /** Entity-level field restrictions (`{ "Resource": ["fieldName"] }`) or legacy flat list. */
  restrictedFields?: Record<string, string[]> | string[];
}

/**
 * Core-level authenticated user interface consumed across `@core/store` and shell UI.
 */
export interface CoreAuthUser extends CoreAuthUserData {
  readonly id: string;
  readonly username: string;
  readonly firstName: string;
  readonly lastName: string;
  readonly phoneNumber: string;
  readonly adminTypeName: string;
  readonly email?: string | null;
  readonly profileImageUrl?: string | null;
  readonly role?: string;
  readonly roles?: AdminRole[];
  readonly permissions?: string[];
  readonly isProtected?: boolean;
  readonly isSuperAdmin?: boolean;
  readonly isTenantSuperAdmin?: boolean;
  readonly tenantId?: string | null;
  readonly restrictedFields?: Record<string, string[]> | string[];
  readonly fullName: string;
  readonly displayName: string;
  readonly isAdmin: boolean;
  /** Returns a shallow-updated user instance/copy (may be undefined on raw persisted objects before rehydration). */
  update?: (updates: Partial<CoreAuthUserData>) => CoreAuthUser;
}
