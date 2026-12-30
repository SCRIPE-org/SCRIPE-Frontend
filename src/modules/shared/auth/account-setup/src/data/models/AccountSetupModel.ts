/**
 * Account Setup Data Models (DTOs)
 *
 * @module auth/account-setup/data/models
 */

export interface ValidateTokenResponse {
  username: string;
  tenantName: string;
  tenantCode?: string;
  email: string;
  userEmail?: string;
  isValid: boolean;
  errorMessage?: string;
  passwordMinLength?: number;
  passwordRequireUppercase?: boolean;
  passwordRequireLowercase?: boolean;
  passwordRequireNumber?: boolean;
  passwordRequireSpecial?: boolean;
  passwordPolicy?: import("@core/common/password-policy").PasswordPolicyDto | null;
  userId?: string;
  firstName?: string;
  lastName?: string;
  phoneNumber?: string;
  profileImageUrl?: string;
  tenantId?: string;
  expiresAt?: string;
}

/**
 * Documentation for module export
 */
export interface SetupCustomFieldDto {
  key: string;
  labelEn: string;
  labelAr?: string;
  placeholderEn?: string;
  placeholderAr?: string;
  valueType: string;
  isRequired: boolean;
  sensitivity: number;
  options?: string | null;
  optionsAr?: string | null;
  sortOrder: number;
  currentValue?: unknown;
}

/**
 * Documentation for module export
 */
export interface ActivateAccountRequest {
  token: string;
  password: string;
  confirmPassword: string;
  firstName?: string;
  lastName?: string;
  phoneNumber?: string;
  profileImageUrl?: string;
  customFieldValues?: Record<string, unknown>;
}

/**
 * Documentation for module export
 */
export interface ActivateAccountResponse {
  success: boolean;
  username?: string;
  /** Backend `ActivateAccountResult.cs` still returns `operationalUsername` in Bucket 1B. */
  operationalUsername?: string;
  tenantName?: string;
  errorMessage?: string;
}
