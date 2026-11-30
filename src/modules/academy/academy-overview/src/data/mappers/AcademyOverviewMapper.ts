import type { AcademyOverviewState } from "../../domain/entities/AcademyOverview";
import type { AcademyOverviewModel } from "../models/AcademyOverviewModel";

export class AcademyOverviewMapper {
  static toEntity(dto: AcademyOverviewModel): AcademyOverviewState {
    const activeProgramsCount = dto.activeProgramsCount ?? 0;
    const activeOfferingsCount = dto.activeOfferingsCount ?? 0;
    const isEmpty = activeProgramsCount === 0 && activeOfferingsCount === 0;

    return {
      stage: isEmpty ? "empty" : "ready",
      isEnabled: Boolean(dto.isEnabled),
      tenantId: dto.tenantId ?? null,
      maxAthletes: dto.maxAthletes ?? 0,
      maxPrograms: dto.maxPrograms ?? 0,
      maxTrainingGroups: dto.maxTrainingGroups ?? 0,
      activeProgramsCount,
      activeOfferingsCount,
      activeEnrollmentsCount: dto.activeEnrollmentsCount ?? 0,
      pendingTrialsCount: dto.pendingTrialsCount ?? 0,
      configuredFeatures: dto.configuredFeatures ?? [],
      statusMessage: dto.statusMessage ?? "",
      error: null,
    };
  }
}
