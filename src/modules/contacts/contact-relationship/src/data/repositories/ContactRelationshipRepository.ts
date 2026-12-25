/**
 * ContactRelationship Repository Implementation
 *
 * Implements IContactRelationshipRepository using the ContactRelationshipService.
 * Uses ContactRelationshipMapper to convert between Models (DTOs) and Entities.
 *
 * Clean Architecture Pattern:
 * - Service handles API calls, returns Models
 * - Repository uses Mapper to convert to Entities
 * - ViewModel uses Repository, works with Entities
 */
import type {
  IContactRelationshipRepository,
  ContactRelationshipListParams,
} from "../../domain/interfaces/IContactRelationshipRepository";
import type { IContactRelationshipService } from "../../domain/interfaces/IContactRelationshipService";
import type { ContactRelationship } from "../../domain/entities/ContactRelationship";
import { ContactRelationshipMapper } from "../mappers/ContactRelationshipMapper";

/**
 * Documentation for module export
 */
export class ContactRelationshipRepository implements IContactRelationshipRepository {
  constructor(private readonly service: IContactRelationshipService) {}

  async getAll(params: ContactRelationshipListParams) {
    const result = await this.service.getAll(params);

    return {
      items: result.items.map((model) => ContactRelationshipMapper.toEntity(model)),
      totalCount: result.totalCount,
      page: result.page,
      pageSize: result.pageSize,
      totalPages: result.totalPages,
      hasNextPage: result.hasNextPage,
      hasPreviousPage: result.hasPreviousPage,
    };
  }

  async getById(id: string): Promise<ContactRelationship> {
    const model = await this.service.getById(id);
    return ContactRelationshipMapper.toEntity(model);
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
