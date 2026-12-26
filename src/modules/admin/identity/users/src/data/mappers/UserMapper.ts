/**
 * User Mapper
 *
 * Converts between UserModel (DTO) and User (Entity).
 * Repository uses this to transform service responses.
 *
 * @module users/data
 */
import { User, type UserData, type UserRoleData } from "../../domain/entities/User";
import {
  UserModel,
  CreateUserModel,
  UpdateUserModel,
  type UserJson,
  type UserRoleJson,
} from "../models/UserModel";
import type { CreateUserRequest, UpdateUserRequest } from "../../domain/entities/UserRequests";
import { z } from "zod";
import {
  safeParseApiResponse,
  uuidField,
  optionalString,
  isoDateString,
  optionalIsoDate,
} from "@core/common/zod-utils";

// ─── User Response Schema ────────────────────────────────────────────────────

const UserRoleJsonSchema = z.object({
  roleId: uuidField(),
  roleNameEn: z.string(),
  roleNameAr: z.string().optional().default(""),
  roleCode: z.string().optional().default(""),
  tenantId: optionalString(),
  tenantName: optionalString(),
  expiresAt: optionalIsoDate(),
  inheritToChildren: z.boolean().optional(),
});

const UserModelSchema = z.object({
  id: uuidField(),
  username: z.string().min(1),
  isActive: z.boolean(),
  createdAt: isoDateString().optional(),
  firstName: optionalString(),
  lastName: optionalString(),
  phoneNumber: optionalString(),
  email: optionalString(),
  lastLoginAt: optionalIsoDate(),
  notes: optionalString(),
  roles: z.array(UserRoleJsonSchema).optional(),
  roleNamesEn: z.array(z.string()).optional(),
  roleNamesAr: z.array(z.string()).optional(),
  groupNamesEn: z.array(z.string()).optional(),
  groupNamesAr: z.array(z.string()).optional(),
  tenantId: optionalString(),
  tenantName: optionalString(),
  isSuperAdmin: z.boolean().optional().default(false),
  canModify: z.boolean().optional().default(true),
  isAccountActivated: z.boolean().optional().default(true),
  mustChangePassword: z.boolean().optional().default(false),
  isProtected: z.boolean().optional().default(false),
});

/**
 * Bidirectional data mapper orchestrating conversion between database DTO formats and frontend domain entities, enforcing null-safe defaults.
 */
export class UserMapper {
  /**
   * Convert UserModel to User Entity
   */
  static toEntity(model: UserModel): User {
    // Validate API response shape before consuming — logs warnings on contract drift
    const validated = safeParseApiResponse(UserModelSchema, model, "User");
    const data: UserData = {
      id: validated.id,
      username: validated.username,
      isActive: validated.isActive,
      createdAt: validated.createdAt ?? "",
      firstName: validated.firstName ?? undefined,
      lastName: validated.lastName ?? undefined,
      phoneNumber: validated.phoneNumber ?? undefined,
      email: validated.email ?? undefined,
      lastLoginAt: validated.lastLoginAt ?? undefined,
      notes: validated.notes ?? undefined,
      roles: validated.roles
        ? UserMapper.toRoleDataList(validated.roles as unknown as UserRoleJson[])
        : undefined,
      roleNamesEn: validated.roleNamesEn,
      roleNamesAr: validated.roleNamesAr,
      tenantId: validated.tenantId ?? undefined,
      tenantName: validated.tenantName ?? undefined,
      isSuperAdmin: validated.isSuperAdmin,
      canModify: validated.canModify,
      groupNamesEn: validated.groupNamesEn,
      groupNamesAr: validated.groupNamesAr,
      isAccountActivated: validated.isAccountActivated,
      mustChangePassword: validated.mustChangePassword,
      isProtected: validated.isProtected,
    };
    return new User(data);
  }

  /**
   * Convert User Entity to UserModel
   */
  static toModel(entity: User): UserModel {
    return new UserModel(
      entity.id,
      entity.username,
      entity.isActive,
      entity.createdAt,
      entity.firstName,
      entity.lastName,
      entity.phoneNumber,
      entity.email,
      entity.lastLoginAt,
      entity.notes,
      entity.roles,
      entity.data.roleNamesEn,
      entity.data.roleNamesAr,
      entity.tenantId,
      entity.tenantName,
      entity.isSuperAdmin,
      entity.canModify,
      undefined,
      entity.data.groupNamesEn,
      entity.data.groupNamesAr,
      entity.isAccountActivated,
      entity.mustChangePassword,
      entity.isProtected,
    );
  }

  /**
   * Convert UserJson (raw API) to User Entity
   * Shortcut for fromJson -> toEntity
   */
  static fromJsonToEntity(json: UserJson): User {
    const model = UserModel.fromJson(json);
    return UserMapper.toEntity(model);
  }

  /**
   * Convert User Entity to UserJson
   * Shortcut for toModel -> toJson
   */
  static toJsonFromEntity(entity: User): UserJson {
    const model = UserMapper.toModel(entity);
    return model.toJson();
  }

  /**
   * Map CreateUserRequest (domain) to CreateUserModel (data)
   */
  static toCreateModel(request: CreateUserRequest): CreateUserModel {
    return new CreateUserModel(
      request.username,
      request.email,
      request.firstName,
      request.lastName,
      request.phoneNumber,
      request.notes,
      request.tenantId,
      request.roleIds,
      request.userGroupIds,
    );
  }

  /**
   * Map UpdateUserRequest (domain) to UpdateUserModel (data)
   */
  static toUpdateModel(request: UpdateUserRequest): UpdateUserModel {
    return new UpdateUserModel(
      request.firstName,
      request.lastName,
      request.phoneNumber,
      request.email,
      request.notes,
      request.isActive,
    );
  }

  /**
   * Convert UserRoleJson list to UserRoleData list
   */
  static toRoleDataList(roles: UserRoleJson[]): UserRoleData[] {
    return roles.map((r) => UserMapper.toRoleData(r));
  }

  /**
   * Convert single UserRoleJson to UserRoleData
   */
  static toRoleData(role: UserRoleJson): UserRoleData {
    return {
      roleId: role.roleId,
      roleNameEn: role.roleNameEn,
      roleNameAr: role.roleNameAr ?? "",
      roleCode: role.roleCode ?? "",
      tenantId: role.tenantId ?? undefined,
      tenantName: role.tenantName ?? undefined,
      expiresAt: role.expiresAt ?? undefined,
      inheritToChildren: role.inheritToChildren,
    };
  }
}
