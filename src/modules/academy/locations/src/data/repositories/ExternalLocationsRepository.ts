import type { IExternalLocationsRepository } from "../../domain/interfaces/IExternalLocationsRepository";
import type { IExternalLocationsService } from "../../domain/interfaces/IExternalLocationsService";
import type {
  ExternalLocation,
  CreateLocationPayload,
} from "../../domain/entities/ExternalLocation";
import { ExternalLocationMapper } from "../mappers/ExternalLocationMapper";

export class ExternalLocationsRepository implements IExternalLocationsRepository {
  constructor(private readonly service: IExternalLocationsService) {}

  async fetchLocations(branchId?: string): Promise<ExternalLocation[]> {
    const dtos = await this.service.getLocations(branchId);
    return dtos.map(ExternalLocationMapper.toEntity);
  }

  async createLocation(payload: CreateLocationPayload): Promise<ExternalLocation> {
    const created = await this.service.createLocation(
      ExternalLocationMapper.toCreateRequest(payload),
    );
    return ExternalLocationMapper.toEntity(created);
  }
}
