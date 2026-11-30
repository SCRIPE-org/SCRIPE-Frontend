import type { IAcademySportsRepository } from "../../domain/interfaces/IAcademySportsRepository";
import type { IAcademySportsService } from "../../domain/interfaces/IAcademySportsService";
import type {
  AcademySetupSport,
  SportDiscipline,
} from "../../domain/entities/AcademySetupSport";

export class AcademySportsRepository implements IAcademySportsRepository {
  constructor(private readonly service: IAcademySportsService) {}

  async getSetupSports(signal?: AbortSignal): Promise<AcademySetupSport[]> {
    return this.service.getSetupSports(signal);
  }

  async enableSport(sportId: string): Promise<void> {
    await this.service.enableSport(sportId);
  }

  async disableSport(sportId: string): Promise<void> {
    await this.service.disableSport(sportId);
  }

  async getDisciplines(
    sportId: string,
    signal?: AbortSignal
  ): Promise<SportDiscipline[]> {
    return this.service.getDisciplines(sportId, signal);
  }
}
