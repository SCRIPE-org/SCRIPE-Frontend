/**
 * OrganizationProfile Repository Implementation
 *
 * Implements IOrganizationProfileRepository using the OrganizationProfileService.
 * Uses OrganizationProfileMapper to convert between Models (DTOs) and Entities.
 *
 * Clean Architecture Pattern:
 * - Service handles API calls, returns Models
 * - Repository uses Mapper to convert to Entities
 * - ViewModel uses Repository, works with Entities
 */
import type {
  IOrganizationProfileRepository,
  OrganizationProfileListParams,
} from "../../domain/interfaces/IOrganizationProfileRepository";
import type { IOrganizationProfileService } from "../../domain/interfaces/IOrganizationProfileService";
import type { OrganizationProfile } from "../../domain/entities/OrganizationProfile";
import { OrganizationProfileMapper } from "../mappers/OrganizationProfileMapper";

/**
 * Documentation for module export
 */
export class OrganizationProfileRepository implements IOrganizationProfileRepository {
  constructor(private readonly service: IOrganizationProfileService) {}

  async getAll(params: OrganizationProfileListParams) {
    const result = await this.service.getAll(params);

    return {
      items: result.items.map((model) => OrganizationProfileMapper.toEntity(model)),
      totalCount: result.totalCount,
      page: result.page,
      pageSize: result.pageSize,
      totalPages: result.totalPages,
      hasNextPage: result.hasNextPage,
      hasPreviousPage: result.hasPreviousPage,
    };
  }

  async getById(id: string): Promise<OrganizationProfile> {
    const model = await this.service.getById(id);
    return OrganizationProfileMapper.toEntity(model);
  }

  async create(data: Record<string, unknown>): Promise<string> {
    const response = await this.service.create(data);
    return response.id;
  }

  async update(id: string, data: Record<string, unknown>): Promise<void> {
    await this.service.update(id, data);
  }

  async delete(id: string): Promise<void> {
    await this.service.delete(id);
  }
}
