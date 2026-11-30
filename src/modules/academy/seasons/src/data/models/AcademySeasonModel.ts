import type { SeasonStatus } from "../../domain/entities/AcademySeason";

/** Wire DTO returned by the Academy Seasons API. */
export interface AcademySeasonModel {
  id: string;
  nameEn: string;
  nameAr: string;
  startDate: string;
  endDate: string;
  status: SeasonStatus;
  code?: string;
}

/** Wire request DTO for creating a new Academy Season. */
export interface CreateSeasonRequestModel {
  nameEn: string;
  nameAr: string;
  startDate: string;
  endDate: string;
}

/** Wire request DTO for updating an existing Academy Season. */
export interface UpdateSeasonRequestModel {
  nameEn: string;
  nameAr: string;
  startDate: string;
  endDate: string;
  status: SeasonStatus;
}
