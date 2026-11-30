import type { IApiService } from "@core/interfaces/api.interface";
import { ACADEMY_OVERVIEW_ENDPOINTS } from "./academy-overview.endpoints";
import type { IAcademyOverviewService } from "../../domain/interfaces/IAcademyOverviewService";
import type { AcademyOverviewState } from "../../domain/entities/AcademyOverview";
import type { AcademyOverviewModel } from "../models/AcademyOverviewModel";
import { AcademyOverviewMapper } from "../mappers/AcademyOverviewMapper";

export class AcademyOverviewService implements IAcademyOverviewService {
  constructor(private readonly api: IApiService) {}

  async getOverview(): Promise<AcademyOverviewState> {
    try {
      const url = ACADEMY_OVERVIEW_ENDPOINTS.GET();
      const res = await this.api.get<AcademyOverviewModel>(url);
      return AcademyOverviewMapper.toEntity(res);
    } catch (err: unknown) {
      const status =
        err && typeof err === "object"
          ? "status" in err && typeof (err as { status: unknown }).status === "number"
            ? (err as { status: number }).status
            : "response" in err &&
                typeof (err as { response?: { status?: unknown } }).response?.status === "number"
              ? (err as { response: { status: number } }).response.status
              : null
          : null;
      const isUnauthorized = status === 401 || status === 403;

      return {
        stage: isUnauthorized ? "unauthorized" : "failed",
        isEnabled: false,
        tenantId: null,
        maxAthletes: 0,
        maxPrograms: 0,
        maxTrainingGroups: 0,
        activeProgramsCount: 0,
        activeOfferingsCount: 0,
        activeEnrollmentsCount: 0,
        pendingTrialsCount: 0,
        configuredFeatures: [],
        statusMessage: "",
        error: err instanceof Error ? err.message : "Failed to load Academy overview",
      };
    }
  }
}
