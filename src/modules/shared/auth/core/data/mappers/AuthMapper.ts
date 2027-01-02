/**
 * Authentication Mappers
 *
 * Handles conversion between authentication domain models and external data formats.
 * Follows Single Responsibility Principle by separating serialization concerns
 * from domain logic.
 *
 * Clean Architecture:
 * - API Response → Model.fromJson() → Model
 * - Model → Mapper.toEntity() → Entity (used in app)
 * - Entity → Mapper.toModel() → Model.toJson() → API Request
 *
 * @module auth/data
 */

import { LoginRequest, LoginResponse } from "../../domain/entities/Auth";
import { SessionPrincipal } from "../../domain/entities/SessionPrincipal";
import type { UserRole, PermissionCode } from "@core/common/types/permissions";
import {
  type CustomerAccountProfileJson,
  type LoginRequestJson,
  type LoginResponseJson,
  type UserProfileJson,
} from "../models/AuthModel";

interface LoginResponseLike {
  isSuccessful: boolean;
  accessToken: string;
  mustChangePassword?: boolean;
  requireMfaEnrollment?: boolean;
  subscriptionStatus?: string | null;
  gracePhase?: string | null;
  editionName?: string | null;
  userProfile?: unknown;
  defaultRedirectPath?: string | null;
  lastWorkspaceKey?: string | null;
}

function normalizeNullableString(value: unknown): string | null {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function matchesAccountType(profile: object, type: "user" | "customer_account"): boolean {
  return (
    (!("principalType" in profile) || profile.principalType === type) &&
    (!("isOperationalUser" in profile) || profile.isOperationalUser === (type === "user"))
  );
}

function isUserProfileJson(value: unknown): value is UserProfileJson {
  if (!value || typeof value !== "object") return false;
  const profile = value as Record<string, unknown>;
  return (
    matchesAccountType(profile, "user") &&
    typeof profile.id === "string" &&
    profile.id.trim().length > 0 &&
    typeof profile.username === "string" &&
    profile.username.trim().length > 0 &&
    typeof profile.isSuperUser === "boolean" &&
    typeof profile.isProtected === "boolean" &&
    Array.isArray(profile.permissions) &&
    Array.isArray(profile.roles)
  );
}

export class AuthMapper {
  // ===== Login Request =====

  /**
   * Convert JSON/API response to LoginRequest domain model
   */
  static loginRequestFromJson(json: LoginRequestJson): LoginRequest {
    return new LoginRequest({
      identifier: json.identifier || "",
      password: json.password || "",
      tenantId: json.tenantId,
      deviceInfo: json.deviceInfo,
    });
  }

  /**
   * Convert LoginRequest domain model to JSON for API requests
   */
  static loginRequestToJson(request: LoginRequest): LoginRequestJson {
    return {
      identifier: request.identifier,
      password: request.password,
      tenantId: request.tenantId,
      deviceInfo: request.deviceInfo,
    };
  }

  // ===== Login Response =====

  /**
   * Convert JSON/API response to LoginResponse domain model
   */
  static loginResponseFromJson(json: LoginResponseJson): LoginResponse {
    return new LoginResponse({
      success: json.success || false,
      accessToken: json.accessToken || "",
      mustChangePassword: json.mustChangePassword,
      requireMfaEnrollment: json.requireMfaEnrollment,
    });
  }

  /**
   * Convert LoginResponseModel to LoginResponse entity
   */
  static loginResponseFromModel(
    model: LoginResponseLike,
    principalType: "user" | "customer_account" = "user",
  ): LoginResponse {
    return new LoginResponse({
      success: model.isSuccessful,
      accessToken: model.accessToken,
      mustChangePassword: model.mustChangePassword,
      requireMfaEnrollment: model.requireMfaEnrollment,
      subscriptionStatus: model.subscriptionStatus,
      gracePhase: model.gracePhase,
      editionName: model.editionName,
      userProfile:
        principalType === "customer_account" ? null : AuthMapper.userFromUnknown(model.userProfile),
      defaultRedirectPath: model.defaultRedirectPath ?? "/",
      lastWorkspaceKey: model.lastWorkspaceKey ?? null,
    });
  }

  /**
   * Convert LoginResponse domain model to JSON
   */
  static loginResponseToJson(response: LoginResponse): LoginResponseJson {
    return {
      success: response.success,
      accessToken: response.accessToken,
    };
  }

  // ===== SessionPrincipal Mapping (for getCurrentPrincipal response) =====

  /**
   * Convert JSON/API response to SessionPrincipal domain model.
   * Maps the UserResponse from backend including permissions.
   *
   * Defensive: handles both object (normal) and string (double-serialized
   * fallback) inputs so the app never crashes on a middleware regression.
   */
  static userFromJson(json: UserProfileJson | string): SessionPrincipal {
    // Defensive guard: if middleware double-serializes, parse the string
    const data: UserProfileJson = typeof json === "string" ? JSON.parse(json) : json;

    if (
      !data ||
      typeof data !== "object" ||
      !matchesAccountType(data, "user") ||
      typeof data.id !== "string" ||
      !data.id.trim() ||
      typeof data.username !== "string" ||
      !data.username.trim() ||
      data.isActive === false ||
      !Array.isArray(data.permissions) ||
      (data.roles != null && !Array.isArray(data.roles))
    ) {
      throw new Error("invalid_user_profile");
    }

    const mappedRoles: UserRole[] = (data.roles || []).map((r: any) => ({
      roleId: r.roleId || "",
      roleName: r.roleNameEn || r.roleName || r.roleCode || "",
      roleCode: r.roleCode || "",
      tenantId: r.tenantId ?? undefined,
      tenantName: r.tenantName ?? undefined,
      expiresAt: r.expiresAt ?? undefined,
      isTenantSuperUser: typeof r.isTenantSuperUser === "boolean" ? r.isTenantSuperUser : undefined,
      priority: typeof r.priority === "number" ? r.priority : undefined,
      inheritedPermissions: (r.inheritedPermissions || []) as PermissionCode[],
    }));

    const isImpersonating = data.isImpersonating === true;

    return new SessionPrincipal({
      id: data.id || "",
      username: data.username || "",
      firstName: data.firstName || "",
      lastName: data.lastName || "",
      phoneNumber: data.phoneNumber || "",
      userTypeName: (data as any).userTypeName || "",
      email: data.email || "",
      profileImageUrl: data.profileImageUrl ?? null,
      role: data.roles?.[0]?.roleCode || data.roles?.[0]?.roleNameEn || undefined,
      roles: mappedRoles,
      permissions: data.permissions || [],
      isProtected: data.isProtected === true,
      principalType: "user",
      isSuperUser: data.isSuperUser === true,
      isTenantSuperUser:
        typeof (data as any).isTenantSuperUser === "boolean"
          ? (data as any).isTenantSuperUser
          : undefined,
      isImpersonating,
      impersonatorUserId: isImpersonating
        ? normalizeNullableString(data.impersonatorUserId)
        : null,
      impersonatorUsername: isImpersonating
        ? normalizeNullableString(data.impersonatorUsername)
        : null,
      impersonationExpiresAtUtc: isImpersonating
        ? normalizeNullableString(data.impersonationExpiresAtUtc)
        : null,
      tenantId: data.tenantId ?? null,
      restrictedFields: data.restrictedFields ?? undefined,
    });
  }

  static customerAccountFromJson(raw: CustomerAccountProfileJson | string): SessionPrincipal {
    const profile: CustomerAccountProfileJson = typeof raw === "string" ? JSON.parse(raw) : raw;
    if (
      !profile ||
      typeof profile !== "object" ||
      !matchesAccountType(profile, "customer_account") ||
      "restrictedFields" in profile ||
      "role" in profile ||
      typeof profile.id !== "string" ||
      !profile.id.trim() ||
      typeof profile.tenantId !== "string" ||
      !profile.tenantId.trim() ||
      typeof profile.username !== "string" ||
      !profile.username.trim() ||
      profile.isActive !== true ||
      typeof profile.isEmailVerified !== "boolean" ||
      typeof profile.isPhoneVerified !== "boolean" ||
      "userTypeName" in profile ||
      "roles" in profile ||
      "permissions" in profile ||
      "isSuperUser" in profile ||
      "isTenantSuperUser" in profile ||
      "isImpersonating" in profile ||
      "impersonatorUserId" in profile ||
      "impersonatorUsername" in profile ||
      "impersonationExpiresAtUtc" in profile
    ) {
      throw new Error("invalid_customer_account_profile");
    }
    return new SessionPrincipal({
      id: profile.id,
      principalType: "customer_account",
      tenantId: profile.tenantId,
      username: profile.username,
      firstName: profile.firstName ?? "",
      lastName: profile.lastName ?? "",
      phoneNumber: profile.phoneNumber ?? "",
      email: profile.email,
      profileImageUrl: profile.imageUrl,
      userTypeName: "",
      roles: [],
      permissions: [],
      isSuperUser: false,
      isTenantSuperUser: false,
    });
  }

  static userFromUnknown(value: unknown): SessionPrincipal | null {
    if (value instanceof SessionPrincipal) return value.isOperationalUser ? value : null;
    if (typeof value === "string") {
      try {
        value = JSON.parse(value);
      } catch {
        return null;
      }
    }
    if (isUserProfileJson(value) && value.isActive !== false) return AuthMapper.userFromJson(value);
    return null;
  }
}
