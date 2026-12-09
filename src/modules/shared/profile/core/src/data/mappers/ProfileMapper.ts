/**
 * Profile Mapper
 *
 * Transforms API DTOs ↔ Domain Entities.
 * Single responsibility: data transformation only.
 */
import type { AdminProfile } from "../../domain/entities/AdminProfile";
import type { ActiveSession } from "../../domain/entities/ActiveSession";
import type { SecurityLogEntry } from "../../domain/entities/SecurityLogEntry";
import type { ExternalLogin } from "../../domain/entities/ExternalLogin";
import type {
  AdminProfileDto,
  ActiveSessionDto,
  SecurityLogEntryDto,
  ExternalLoginDto,
} from "../models/ProfileModels";
import { mapPrincipalContext } from "./SovereignAccountIdentityMapper";

/**
 * Bidirectional data mapper orchestrating conversion between database DTO formats and frontend domain entities, enforcing null-safe defaults.
 */
export const ProfileMapper = {
  toAdminProfile(dto: AdminProfileDto): AdminProfile {
    const principalContext = mapPrincipalContext(dto.principalContext);
    const availableBranches = principalContext
      ? principalContext.availableBranches.map((b) => ({
          id: b.branchId,
          name: b.branchName,
          isCurrent: b.isCurrent,
        }))
      : dto.availableAcademies ||
        (dto.academies
          ? dto.academies.map((a) => ({
              id: a.id,
              name: a.name,
              isCurrent: a.isCurrent ?? a.isPrimary ?? false,
            }))
          : []);

    return {
      id: dto.id ?? dto.adminId ?? "",
      username: dto.username ?? "",
      firstName: dto.firstName ?? "",
      lastName: dto.lastName ?? "",
      phoneNumber: dto.phoneNumber ?? "",
      email: dto.email ?? "",
      isEmailVerified: dto.isEmailVerified ?? true,
      adminTypeName: dto.adminTypeName ?? "",
      profileImageUrl: dto.profileImageUrl ?? null,
      roles: dto.roles ?? [],
      permissions: dto.permissions ?? [],
      isTwoFactorEnabled: dto.isTwoFactorEnabled ?? false,
      backupCodesRemaining: dto.backupCodesRemaining ?? null,
      isPasswordExpired: dto.isPasswordExpired ?? false,
      daysUntilPasswordExpiry: dto.daysUntilPasswordExpiry ?? null,
      passwordLastChanged: dto.passwordLastChanged ? new Date(dto.passwordLastChanged) : null,
      staffCode: dto.staffCode ?? undefined,
      bio: dto.bio ?? undefined,
      clubAffiliation: dto.organizationAffiliation ?? dto.clubAffiliation ?? undefined,
      activeBranchId: principalContext?.activeBranchId ?? dto.activeBranchId ?? undefined,
      activeBranchName: principalContext?.activeBranchName ?? dto.activeBranchName ?? undefined,
      editionName: dto.editionName ?? undefined,
      isAvailableForOperations: dto.isAvailableForOperations ?? true,
      securityScore: dto.securityScore ?? 0,
      principalContext,
      availableAcademies: availableBranches,
      customFields: dto.customFields ?? [],
      rowVersion: dto.rowVersion ?? undefined,
    };
  },

  toActiveSession(dto: ActiveSessionDto): ActiveSession {
    return {
      tokenId: dto.tokenId,
      deviceInfo: dto.deviceInfo ?? "Unknown device",
      ipAddress: dto.ipAddress ?? "Unknown",
      createdAt: new Date(dto.createdAt),
      expiresAt: new Date(dto.expiresAt),
      isCurrent: dto.isCurrent,
    };
  },

  toActiveSessions(dtos: ActiveSessionDto[]): ActiveSession[] {
    return dtos.map(ProfileMapper.toActiveSession);
  },

  toSecurityLogEntry(dto: SecurityLogEntryDto): SecurityLogEntry {
    return {
      id: dto.id,
      eventType: dto.eventType,
      description: dto.description ?? "",
      ipAddress: dto.ipAddress ?? null,
      userAgent: dto.userAgent ?? null,
      timestamp: new Date(dto.timestamp),
      details: dto.details
        ? typeof dto.details === "string"
          ? dto.details
          : JSON.stringify(dto.details)
        : null,
    };
  },

  toSecurityLog(dtos: SecurityLogEntryDto[]): SecurityLogEntry[] {
    return dtos.map(ProfileMapper.toSecurityLogEntry);
  },

  toExternalLogin(dto: ExternalLoginDto): ExternalLogin {
    return {
      id: dto.id,
      providerName: dto.providerName,
      providerKey: dto.providerKey,
      email: dto.email ?? null,
      displayName: dto.displayName ?? null,
      linkedAt: new Date(dto.linkedAt),
      lastUsedAt: dto.lastUsedAt ? new Date(dto.lastUsedAt) : null,
    };
  },

  toExternalLogins(dtos: ExternalLoginDto[]): ExternalLogin[] {
    return dtos.map(ProfileMapper.toExternalLogin);
  },
};
