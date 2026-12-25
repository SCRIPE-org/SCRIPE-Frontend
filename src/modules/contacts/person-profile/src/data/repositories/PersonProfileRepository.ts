/**
 * PersonProfile Repository Implementation
 *
 * Implements IPersonProfileRepository using the PersonProfileService.
 * Uses PersonProfileMapper to convert between Models (DTOs) and Entities.
 *
 * Clean Architecture Pattern:
 * - Service handles API calls, returns Models
 * - Repository uses Mapper to convert to Entities
 * - ViewModel uses Repository, works with Entities
 */
import type {
  IPersonProfileRepository,
  PersonProfileListParams,
} from "../../domain/interfaces/IPersonProfileRepository";
import type { IPersonProfileService } from "../../domain/interfaces/IPersonProfileService";
import type { PersonProfile } from "../../domain/entities/PersonProfile";
import { PersonProfileMapper } from "../mappers/PersonProfileMapper";

/**
 * Documentation for module export
 */
export class PersonProfileRepository implements IPersonProfileRepository {
  constructor(private readonly service: IPersonProfileService) {}

  async getAll(params: PersonProfileListParams) {
    const result = await this.service.getAll(params);

    return {
      items: result.items.map((model) => PersonProfileMapper.toEntity(model)),
      totalCount: result.totalCount,
      page: result.page,
      pageSize: result.pageSize,
      totalPages: result.totalPages,
      hasNextPage: result.hasNextPage,
      hasPreviousPage: result.hasPreviousPage,
    };
  }

  async getById(id: string): Promise<PersonProfile> {
    const model = await this.service.getById(id);
    return PersonProfileMapper.toEntity(model);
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
