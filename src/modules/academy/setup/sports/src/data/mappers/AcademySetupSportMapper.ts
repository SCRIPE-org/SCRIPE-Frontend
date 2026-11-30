import type {
  AcademySetupSport,
  SportDiscipline,
} from "../../domain/entities/AcademySetupSport";
import type {
  AcademySetupSportModel,
  SportDisciplineModel,
} from "../models/AcademySetupSportModel";

export class AcademySetupSportMapper {
  static toEntity(dto: AcademySetupSportModel): AcademySetupSport {
    const resolvedId = dto.sportId || dto.id || "";
    return {
      id: resolvedId,
      sportId: resolvedId,
      code: dto.code ?? "",
      nameEn: dto.nameEn ?? "",
      nameAr: dto.nameAr ?? "",
      descriptionEn: dto.descriptionEn ?? null,
      descriptionAr: dto.descriptionAr ?? null,
      isEnabled: Boolean(dto.isEnabled),
      activeProgramsCount: dto.activeProgramsCount ?? 0,
    };
  }

  static toDisciplineEntity(dto: SportDisciplineModel): SportDiscipline {
    return {
      id: dto.id,
      sportId: dto.sportId,
      code: dto.code ?? "",
      nameEn: dto.nameEn ?? "",
      nameAr: dto.nameAr ?? "",
      descriptionEn: dto.descriptionEn ?? null,
      descriptionAr: dto.descriptionAr ?? null,
      isActive: Boolean(dto.isActive),
    };
  }
}
