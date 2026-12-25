/**
 * ContactRole Repository Implementation
 *
 * Implements IContactRoleRepository using the ContactRoleService.
 * Uses ContactRoleMapper to convert between Models (DTOs) and Entities.
 *
 * Clean Architecture Pattern:
 * - Service handles API calls, returns Models
 * - Repository uses Mapper to convert to Entities
 * - ViewModel uses Repository, works with Entities
 */
import type {
  IContactRoleRepository,
  ContactRoleListParams,
} from "../../domain/interfaces/IContactRoleRepository";
import type { IContactRoleService } from "../../domain/interfaces/IContactRoleService";
import type { ContactRole } from "../../domain/entities/ContactRole";
import { ContactRoleMapper } from "../mappers/ContactRoleMapper";

/**
 * Documentation for module export
 */
export class ContactRoleRepository implements IContactRoleRepository {
  constructor(private readonly service: IContactRoleService) {}

  async getAll(params: ContactRoleListParams) {
    const result = await this.service.getAll(params);

    return {
      items: result.items.map((model) => ContactRoleMapper.toEntity(model)),
      totalCount: result.totalCount,
      page: result.page,
      pageSize: result.pageSize,
      totalPages: result.totalPages,
      hasNextPage: result.hasNextPage,
      hasPreviousPage: result.hasPreviousPage,
    };
  }

  async getById(id: string): Promise<ContactRole> {
    const model = await this.service.getById(id);
    return ContactRoleMapper.toEntity(model);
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
