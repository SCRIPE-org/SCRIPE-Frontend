import type {
  AcademyProgram,
  CreateProgramPayload,
  SportTaxonomyItem,
} from "../../domain/entities/AcademyProgram";
import type {
  AcademyProgramModel,
  CreateProgramRequestModel,
  SportTaxonomyItemModel,
} from "../models/AcademyProgramModel";

/** Maps Academy Program and Sport Taxonomy wire DTOs to and from domain entities. */
export class AcademyProgramMapper {
  static toEntity(dto: AcademyProgramModel): AcademyProgram {
    return {
      id: dto.id,
      sportId: dto.sportId,
      disciplineId: dto.disciplineId ?? null,
      code: dto.code,
      nameEn: dto.nameEn,
      nameAr: dto.nameAr ?? "",
      descriptionEn: dto.descriptionEn ?? null,
      descriptionAr: dto.descriptionAr ?? null,
      minAge: dto.minAge ?? 0,
      maxAge: dto.maxAge ?? 0,
      level: dto.level ?? "Beginner",
      genderCriteria: dto.genderCriteria ?? "Mixed",
      status: dto.status ?? "Draft",
      version: dto.version ?? 1,
      groupsCount: dto.groupsCount,
    };
  }

  static toCreateRequest(payload: CreateProgramPayload): CreateProgramRequestModel {
    return {
      sportId: payload.sportId,
      disciplineId: payload.disciplineId ?? null,
      code: payload.code,
      nameEn: payload.nameEn,
      nameAr: payload.nameAr,
      descriptionEn: payload.descriptionEn ?? null,
      descriptionAr: payload.descriptionAr ?? null,
      minAge: payload.minAge,
      maxAge: payload.maxAge,
      level: payload.level,
      genderCriteria: payload.genderCriteria,
    };
  }

  static toSportEntity(dto: SportTaxonomyItemModel): SportTaxonomyItem {
    return {
      id: dto.id,
      code: dto.code,
      nameEn: dto.nameEn,
      nameAr: dto.nameAr ?? "",
      descriptionEn: dto.descriptionEn ?? null,
      descriptionAr: dto.descriptionAr ?? null,
      isActive: dto.isActive ?? true,
    };
  }
}
