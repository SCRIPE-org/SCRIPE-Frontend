/**
 * CustomerAccounts Mapper
 *
 * Converts raw DTOs from the API to domain entities.
 * Null-coalesces all nullable fields to safe defaults.
 */

import { CustomerAccountsEntity } from "../../domain/entities/CustomerAccountsEntity";
import type {
  CustomerAccountsListModel,
  CustomerAccountsDetailModel,
} from "../models/CustomerAccountsModel";
import { z } from "zod";
import { safeParseApiResponse, uuidField, optionalString } from "@core/common/zod-utils";

// ─── Zod Schemas ─────────────────────────────────────────────────────────────

const CustomerAccountsListModelSchema = z.object({
  id: uuidField(),
  username: optionalString(),
  firstName: optionalString(),
  lastName: optionalString(),
  email: optionalString(),
  isActive: z.boolean().optional().default(false),
});

const CustomerAccountsDetailModelSchema = z.object({
  id: uuidField(),
  username: optionalString(),
  firstName: optionalString(),
  lastName: optionalString(),
  middleName: optionalString(),
  email: optionalString(),
  isEmailVerified: z.boolean().optional().default(false),
  phoneNumber: optionalString(),
  isPhoneVerified: z.boolean().optional().default(false),
  birthDate: optionalString(),
  gender: z.number().int().optional().nullable(),
  imageUrl: optionalString(),
  country: optionalString(),
  government: optionalString(),
  city: optionalString(),
  isActive: z.boolean().optional().default(false),
  lastLoginAt: optionalString(),
  createdAt: optionalString(),
});

/**
 * Bidirectional data mapper orchestrating conversion between database DTO formats and frontend domain entities, enforcing null-safe defaults.
 */
export class CustomerAccountsMapper {
  /** Map list-level DTO → domain entity (subset of fields) */
  static toEntity(dto: CustomerAccountsListModel): CustomerAccountsEntity {
    const validated = safeParseApiResponse(
      CustomerAccountsListModelSchema,
      dto,
      "CustomerAccountsListItem",
    );

    return new CustomerAccountsEntity({
      id: validated.id,
      username: validated.username ?? "",
      firstName: validated.firstName ?? "",
      lastName: validated.lastName ?? "",
      middleName: "",
      email: validated.email ?? "",
      isEmailVerified: false,
      phoneNumber: "",
      isPhoneVerified: false,
      birthDate: "",
      gender: null,
      imageUrl: "",
      country: "",
      government: "",
      city: "",
      isActive: validated.isActive ?? false,
      lastLoginAt: "",
      createdAt: "",
    });
  }

  /** Map detail-level DTO → domain entity (all fields) */
  static toDetailEntity(dto: CustomerAccountsDetailModel): CustomerAccountsEntity {
    const validated = safeParseApiResponse(
      CustomerAccountsDetailModelSchema,
      dto,
      "CustomerAccountsDetail",
    );

    return new CustomerAccountsEntity({
      id: validated.id,
      username: validated.username ?? "",
      firstName: validated.firstName ?? "",
      lastName: validated.lastName ?? "",
      middleName: validated.middleName ?? "",
      email: validated.email ?? "",
      isEmailVerified: validated.isEmailVerified ?? false,
      phoneNumber: validated.phoneNumber ?? "",
      isPhoneVerified: validated.isPhoneVerified ?? false,
      birthDate: validated.birthDate ?? "",
      gender: validated.gender ?? null,
      imageUrl: validated.imageUrl ?? "",
      country: validated.country ?? "",
      government: validated.government ?? "",
      city: validated.city ?? "",
      isActive: validated.isActive ?? false,
      lastLoginAt: validated.lastLoginAt ?? "",
      createdAt: validated.createdAt ?? "",
    });
  }
}
