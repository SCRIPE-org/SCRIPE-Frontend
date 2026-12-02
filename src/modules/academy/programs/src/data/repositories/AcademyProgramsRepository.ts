import type { IAcademyProgramsRepository } from "../../domain/interfaces/IAcademyProgramsRepository";
import type { IAcademyProgramsService } from "../../domain/interfaces/IAcademyProgramsService";
import type {
  AcademyProgram,
  CreateProgramPayload,
  SportTaxonomyItem,
} from "../../domain/entities/AcademyProgram";
import { AcademyProgramMapper } from "../mappers/AcademyProgramMapper";

export class AcademyProgramsRepository implements IAcademyProgramsRepository {
  constructor(private readonly service: IAcademyProgramsService) {}

  async fetchPrograms(
    sportId?: string,
    isPublishedOnly?: boolean,
    sortBy?: string,
    sortDirection?: "asc" | "desc"
  ): Promise<AcademyProgram[]> {
    const dtos = await this.service.getPrograms(sportId, isPublishedOnly, sortBy, sortDirection);
    return dtos.map(AcademyProgramMapper.toEntity);
  }

  async fetchProgramById(id: string): Promise<AcademyProgram> {
    const dto = await this.service.getProgramById(id);
    return AcademyProgramMapper.toEntity(dto);
  }

  async createProgram(payload: CreateProgramPayload): Promise<AcademyProgram> {
    const created = await this.service.createProgram(
      AcademyProgramMapper.toCreateRequest(payload)
    );
    return AcademyProgramMapper.toEntity(created);
  }

  async publishProgram(id: string): Promise<AcademyProgram> {
    const updated = await this.service.publishProgram(id);
    return AcademyProgramMapper.toEntity(updated);
  }

  async fetchSports(): Promise<SportTaxonomyItem[]> {
    const dtos = await this.service.getSports();
    return dtos.map(AcademyProgramMapper.toSportEntity);
  }
}
