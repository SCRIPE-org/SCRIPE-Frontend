import type { PasswordPolicyDto } from "@core/common/password-policy";
import type { UserProfile } from "../entities/UserProfile";
import type { ActiveSession } from "../entities/ActiveSession";
import type { SecurityLogEntry } from "../entities/SecurityLogEntry";
import type { ExternalLogin } from "../entities/ExternalLogin";
import type {
  UpdateProfileRequest,
  ChangePasswordRequest,
  ChangePasswordSessionResult,
  Enable2FAResult,
  InitiateExternalLoginLinkRequest,
  InitiateExternalLoginLinkResponse,
} from "./IProfileRepository";

/**
 * Http API network service for i profile.
 * Maps request properties to core endpoint paths and delegates HTTP client fetching calls.
 */
export interface IProfileService {
  getProfile(): Promise<UserProfile>;
  updateProfile(data: UpdateProfileRequest): Promise<UserProfile>;
  removeAvatar(): Promise<void>;
  getPasswordPolicy(): Promise<PasswordPolicyDto>;
  changePassword(
    data: ChangePasswordRequest,
    sudoToken?: string,
  ): Promise<ChangePasswordSessionResult | void>;
  getSessions(): Promise<ActiveSession[]>;
  revokeSession(tokenId: string, sudoToken?: string): Promise<void>;
  revokeAllSessions(sudoToken?: string): Promise<{ revokedCount: number }>;
  enableCustomerAccount2FA(): Promise<Enable2FAResult>;
  confirmCustomerAccount2FA(code: string): Promise<void>;
  enable2FA(): Promise<Enable2FAResult>;
  confirm2FA(code: string): Promise<void>;
  disable2FA(password: string, twoFactorCode: string): Promise<void>;
  regenerateBackupCodes(twoFactorCode: string): Promise<string[]>;
  getSecurityLog(page?: number, pageSize?: number): Promise<SecurityLogEntry[]>;
  getExternalLogins(): Promise<ExternalLogin[]>;
  initiateExternalLoginLink(
    data: InitiateExternalLoginLinkRequest,
    sudoToken?: string,
  ): Promise<InitiateExternalLoginLinkResponse>;
  unlinkExternalLogin(externalLoginId: string, sudoToken?: string): Promise<void>;
}
