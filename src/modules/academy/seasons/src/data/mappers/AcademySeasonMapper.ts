import type {
  AcademySeason,
  CreateSeasonPayload,
  UpdateSeasonPayload,
} from "../../domain/entities/AcademySeason";
import type {
  AcademySeasonModel,
  CreateSeasonRequestModel,
  UpdateSeasonRequestModel,
} from "../models/AcademySeasonModel";

/** Maps Academy Season wire DTOs to and from domain entities. */
export class AcademySeasonMapper {
  static toEntity(dto: AcademySeasonModel): AcademySeason {
    return {
      id: dto.id,
      nameEn: dto.nameEn,
      nameAr: dto.nameAr ?? "",
      startDate: dto.startDate,
      endDate: dto.endDate,
      status: dto.status ?? "Draft",
      code: dto.code,
    };
  }

  static toCreateRequest(payload: CreateSeasonPayload): CreateSeasonRequestModel {
    return {
      nameEn: payload.nameEn,
      nameAr: payload.nameAr,
      startDate: payload.startDate,
      endDate: payload.endDate,
    };
  }

  static toUpdateRequest(payload: UpdateSeasonPayload): UpdateSeasonRequestModel {
    return {
      nameEn: payload.nameEn,
      nameAr: payload.nameAr,
      startDate: payload.startDate,
      endDate: payload.endDate,
      status: payload.status,
    };
  }
}
