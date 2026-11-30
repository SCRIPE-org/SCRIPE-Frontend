import type { AcademySetupSport, SportDiscipline } from "../entities/AcademySetupSport";

export interface IAcademySportsRepository {
  getSetupSports(signal?: AbortSignal): Promise<AcademySetupSport[]>;
  enableSport(sportId: string): Promise<void>;
  disableSport(sportId: string): Promise<void>;
  getDisciplines(sportId: string, signal?: AbortSignal): Promise<SportDiscipline[]>;
}
