import type {
  BranchSummary,
  CreateOfferingPayload,
  ProgramOffering,
} from "../../domain/entities/ProgramOffering";
import type {
  CreateOfferingRequestModel,
  ProgramOfferingModel,
  RawBranchItemModel,
} from "../models/ProgramOfferingModel";

/** Maps Program Offering and Branch wire DTOs to and from domain entities. */
export class ProgramOfferingMapper {
  static toEntity(dto: ProgramOfferingModel): ProgramOffering {
    return {
      id: dto.id,
      programId: dto.programId,
      branchId: dto.branchId,
      seasonId: dto.seasonId,
      externalLocationId: dto.externalLocationId ?? null,
      nameEn: dto.nameEn,
      nameAr: dto.nameAr ?? "",
      startDate: dto.startDate,
      endDate: dto.endDate,
      maxCapacity: dto.maxCapacity ?? 0,
      minCapacity: dto.minCapacity ?? 0,
      enrolledCount: dto.enrolledCount ?? 0,
      catalogPriceDefinitionId: dto.catalogPriceDefinitionId ?? null,
      status: dto.status ?? "Draft",
    };
  }

  static toCreateRequest(payload: CreateOfferingPayload): CreateOfferingRequestModel {
    return {
      programId: payload.programId,
      branchId: payload.branchId,
      seasonId: payload.seasonId,
      externalLocationId: payload.externalLocationId ?? null,
      nameEn: payload.nameEn,
      nameAr: payload.nameAr,
      startDate: payload.startDate,
      endDate: payload.endDate,
      maxCapacity: payload.maxCapacity,
      minCapacity: payload.minCapacity,
      catalogPriceDefinitionId: payload.catalogPriceDefinitionId ?? null,
    };
  }

  static toBranchSummary(dto: RawBranchItemModel): BranchSummary | null {
    if (!dto?.id) return null;
    return {
      id: dto.id,
      nameEn: dto.nameEn || dto.name || dto.id,
      nameAr: dto.nameAr || dto.name || dto.nameEn || dto.id,
    };
  }
}
