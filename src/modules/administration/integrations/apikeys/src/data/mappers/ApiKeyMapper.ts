import { ApiKey } from "../../domain/entities/ApiKey";
import type { ApiKeyDto } from "../models/ApiKeyDto";

/**
 * Documentation for module export
 */
export class ApiKeyMapper {
  static toEntity(dto: ApiKeyDto): ApiKey {
    return new ApiKey({
      id: dto.id,
      name: dto.name ?? "",
      prefix: dto.prefix ?? "",
      scopes: typeof dto.scopes === "string" ? dto.scopes : undefined,
      expiresAt: dto.expiresAt,
      revokedAt: dto.revokedAt,
      isActive: dto.isActive,
      createdAt: dto.createdAt,
    });
  }
}
