import type { IApiService } from "@core/interfaces/api.interface";
import type { IAcademySeasonsService } from "../../domain/interfaces/IAcademySeasonsService";
import type {
  AcademySeason,
  CreateSeasonPayload,
  UpdateSeasonPayload,
} from "../../domain/entities/AcademySeason";
import type { AcademySeasonModel } from "../models/AcademySeasonModel";
import { ACADEMY_SEASONS_ENDPOINTS } from "./academy-seasons.endpoints";

export class AcademySeasonsService implements IAcademySeasonsService {
  constructor(private readonly api: IApiService) {}

  async getSeasons(): Promise<AcademySeason[]> {
    const url = ACADEMY_SEASONS_ENDPOINTS.LIST();
    return await this.api.get<AcademySeasonModel[]>(url);
  }

  async createSeason(payload: CreateSeasonPayload): Promise<AcademySeason> {
    const url = ACADEMY_SEASONS_ENDPOINTS.CREATE();
    return await this.api.post<AcademySeasonModel>(url, payload);
  }

  async updateSeason(id: string, payload: UpdateSeasonPayload): Promise<AcademySeason> {
    const url = ACADEMY_SEASONS_ENDPOINTS.UPDATE(id);
    return await this.api.put<AcademySeasonModel>(url, payload);
  }
}
