import type { IAcademySeasonsRepository } from "../../domain/interfaces/IAcademySeasonsRepository";
import type { IAcademySeasonsService } from "../../domain/interfaces/IAcademySeasonsService";
import type {
  AcademySeason,
  CreateSeasonPayload,
  UpdateSeasonPayload,
} from "../../domain/entities/AcademySeason";
import { AcademySeasonMapper } from "../mappers/AcademySeasonMapper";

export class AcademySeasonsRepository implements IAcademySeasonsRepository {
  constructor(private readonly service: IAcademySeasonsService) {}

  async fetchSeasons(): Promise<AcademySeason[]> {
    const dtos = await this.service.getSeasons();
    return dtos.map(AcademySeasonMapper.toEntity);
  }

  async createSeason(payload: CreateSeasonPayload): Promise<AcademySeason> {
    const created = await this.service.createSeason(
      AcademySeasonMapper.toCreateRequest(payload)
    );
    return AcademySeasonMapper.toEntity(created);
  }

  async updateSeason(id: string, payload: UpdateSeasonPayload): Promise<AcademySeason> {
    const updated = await this.service.updateSeason(
      id,
      AcademySeasonMapper.toUpdateRequest(payload)
    );
    return AcademySeasonMapper.toEntity(updated);
  }
}
