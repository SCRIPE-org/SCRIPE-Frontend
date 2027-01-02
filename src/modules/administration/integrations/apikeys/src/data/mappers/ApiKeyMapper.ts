import { ApiKey } from "../../domain/entities/ApiKey";
import type { ApiKeyDto } from "../models/ApiKeyDto";
import {
  mapApiKeyEnvironment,
  mapApiKeyIconColor,
  mapApiKeyIconKey,
  mapApiKeyUseCase,
} from "./ApiKeyInsightsMapper";

/**
 * Documentation for module export
 */
export class ApiKeyMapper {
  static toEntity(dto: ApiKeyDto): ApiKey {
    return new ApiKey({
      id: dto.id,
      name: dto.name ?? "",
      description: typeof dto.description === "string" ? dto.description : undefined,
      prefix: dto.prefix ?? "",
      scopes: typeof dto.scopes === "string" ? dto.scopes : undefined,
      expiresAt: dto.expiresAt,
      revokedAt: dto.revokedAt,
      isActive: dto.isActive,
      createdAt: dto.createdAt,
      lastUsedAt:
        dto.lastUsedAt === null || typeof dto.lastUsedAt === "string" ? dto.lastUsedAt : undefined,
      environment: mapApiKeyEnvironment(dto.environment),
      useCase: mapApiKeyUseCase(dto.useCase),
      iconKey: mapApiKeyIconKey(dto.iconKey),
      iconColor: mapApiKeyIconColor(dto.iconColor),
      ownerUserId:
        dto.ownerUserId === null || typeof dto.ownerUserId === "string"
          ? dto.ownerUserId
          : undefined,
      ownerName:
        dto.ownerName === null || typeof dto.ownerName === "string" ? dto.ownerName : undefined,
      ownerEmail:
        dto.ownerEmail === null || typeof dto.ownerEmail === "string" ? dto.ownerEmail : undefined,
      ownerInitials:
        dto.ownerInitials === null || typeof dto.ownerInitials === "string"
          ? dto.ownerInitials
          : undefined,
      notifyOnExpiry: typeof dto.notifyOnExpiry === "boolean" ? dto.notifyOnExpiry : undefined,
      notifyOnUnusualActivity:
        typeof dto.notifyOnUnusualActivity === "boolean" ? dto.notifyOnUnusualActivity : undefined,
    });
  }
}
