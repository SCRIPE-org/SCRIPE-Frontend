import type {
  CreateLocationPayload,
  ExternalLocation,
} from "../../domain/entities/ExternalLocation";
import type {
  CreateLocationRequestModel,
  ExternalLocationModel,
} from "../models/ExternalLocationModel";

/** Maps External Location wire DTOs to and from domain entities. */
export class ExternalLocationMapper {
  static toEntity(dto: ExternalLocationModel): ExternalLocation {
    return {
      id: dto.id,
      branchId: dto.branchId ?? null,
      nameEn: dto.nameEn,
      nameAr: dto.nameAr ?? "",
      address: dto.address ?? null,
      contactName: dto.contactName ?? null,
      contactPhone: dto.contactPhone ?? null,
      notes: dto.notes ?? null,
      availabilityDisclaimer: dto.availabilityDisclaimer ?? "",
      isActive: dto.isActive ?? true,
    };
  }

  static toCreateRequest(payload: CreateLocationPayload): CreateLocationRequestModel {
    return {
      branchId: payload.branchId ?? null,
      nameEn: payload.nameEn,
      nameAr: payload.nameAr,
      address: payload.address ?? null,
      contactName: payload.contactName ?? null,
      contactPhone: payload.contactPhone ?? null,
      notes: payload.notes ?? null,
    };
  }
}
