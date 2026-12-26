/**
 * User Profile Entity
 *
 * Domain entity representing the current B2B enterprise operational user's profile data,
 * multi-tenant memberships, and dynamic custom fields.
 * Mapped from API DTO via ProfileMapper.
 */
import type { AccountPrincipalContext } from "./SovereignAccountEntities";

/** Custom profile field schema and current value item for an enterprise user. */
export interface UserCustomFieldItem {
  key: string;
  labelEn: string;
  labelAr?: string | null;
  placeholderEn?: string | null;
  placeholderAr?: string | null;
  valueType: string;
  isRequired: boolean;
  sensitivity?: number;
  options?: string | null;
  optionsAr?: string | null;
  sortOrder?: number;
  currentValue?: unknown;
}

/** Domain entity for the current B2B enterprise user's profile and memberships. */
export interface UserProfile {
  id: string;
  username: string;
  firstName: string;
  lastName: string;
  phoneNumber: string;
  email: string;
  isEmailVerified?: boolean;
  adminTypeName: string;
  profileImageUrl: string | null;
  roles: Array<{ roleCode?: string; roleName?: string }>;
  permissions: string[];

  // 2FA
  isTwoFactorEnabled: boolean;
  backupCodesRemaining: number | null;

  // Password expiry
  isPasswordExpired: boolean;
  daysUntilPasswordExpiry: number | null;
  passwordLastChanged: Date | null;

  // Enterprise B2B Profile Fields
  staffCode?: string;
  bio?: string;
  clubAffiliation?: string;
  activeBranchId?: string | null;
  activeBranchName?: string;
  editionName?: string;
  isAvailableForOperations?: boolean;
  securityScore?: number;
  principalContext?: AccountPrincipalContext;
  availableAcademies?: Array<{ id: string; name: string; isCurrent: boolean }>;
  customFields?: UserCustomFieldItem[];
  rowVersion?: string;
}
