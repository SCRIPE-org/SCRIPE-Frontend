import type { IApiService } from "@core/interfaces/api.interface";
import type { IAcademySportsService } from "../../domain/interfaces/IAcademySportsService";
import type {
  AcademySetupSport,
  SportDiscipline,
} from "../../domain/entities/AcademySetupSport";
import type {
  AcademySetupSportModel,
  SportDisciplineModel,
} from "../models/AcademySetupSportModel";
import { AcademySetupSportMapper } from "../mappers/AcademySetupSportMapper";
import { ACADEMY_SPORTS_ENDPOINTS } from "./sports.endpoints";

export class AcademySportsService implements IAcademySportsService {
  constructor(private readonly api: IApiService) {}

  async getSetupSports(signal?: AbortSignal): Promise<AcademySetupSport[]> {
    const data = await this.api.get<AcademySetupSportModel[]>(
      ACADEMY_SPORTS_ENDPOINTS.SETUP_SPORTS(),
      undefined,
      signal
    );
    return (data ?? []).map(AcademySetupSportMapper.toEntity);
  }

  async enableSport(sportId: string): Promise<void> {
    await this.api.post(ACADEMY_SPORTS_ENDPOINTS.ENABLE_SPORT(sportId), {});
  }

  async disableSport(sportId: string): Promise<void> {
    await this.api.post(ACADEMY_SPORTS_ENDPOINTS.DISABLE_SPORT(sportId), {});
  }

  async getDisciplines(
    sportId: string,
    signal?: AbortSignal
  ): Promise<SportDiscipline[]> {
    const data = await this.api.get<SportDisciplineModel[]>(
      ACADEMY_SPORTS_ENDPOINTS.DISCIPLINES(sportId),
      undefined,
      signal
    );
    return (data ?? []).map(AcademySetupSportMapper.toDisciplineEntity);
  }
}
