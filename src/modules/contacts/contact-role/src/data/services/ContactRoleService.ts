/**
 * ContactRole Service
 *
 * Handles all API calls for ContactRole.
 * Returns Models (DTOs) - Repository uses Mapper to convert to Entities.
 */
import type { IApiService } from "@core/interfaces/api.interface";
import { buildUrl } from "@/core/config/api-endpoints/_shared";
import { CONTACT_ROLE_ENDPOINTS } from "./contact-role.endpoints";
import {
  ContactRoleModel,
  type ContactRoleJson,
  type ContactRoleListResponseJson,
} from "../models/ContactRoleModel";
import type {
  IContactRoleService,
  ContactRoleListResult,
} from "../../domain/interfaces/IContactRoleService";

/**
 * Service implementation for ContactRole operations
 */
export class ContactRoleService implements IContactRoleService {
  constructor(private readonly api: IApiService) {}

  async getAll(params: {
    page: number;
    pageSize: number;
    search?: string;
    contactId?: string;
  }): Promise<ContactRoleListResult> {
    const url = buildUrl(CONTACT_ROLE_ENDPOINTS.LIST, {
      page: params.page,
      pageSize: params.pageSize,
      search: params.search,
      contactId: params.contactId,
    });

    const response = await this.api.get<ContactRoleListResponseJson>(url);

    return {
      items: response.items.map((json) => ContactRoleModel.fromJson(json)),
      totalCount: response.totalCount,
      page: response.pageNumber,
      pageSize: response.pageSize,
      totalPages: response.totalPages,
      hasNextPage: response.hasNextPage,
      hasPreviousPage: response.hasPreviousPage,
    };
  }

  async getById(id: string): Promise<ContactRoleModel> {
    const json = await this.api.get<ContactRoleJson>(CONTACT_ROLE_ENDPOINTS.BY_ID(id));
    return ContactRoleModel.fromJson(json);
  }

  async create(data: Record<string, unknown>): Promise<{ id: string }> {
    return this.api.post<{ id: string }>(CONTACT_ROLE_ENDPOINTS.CREATE, data);
  }

  async update(id: string, data: Record<string, unknown>): Promise<void> {
    await this.api.put(CONTACT_ROLE_ENDPOINTS.UPDATE(id), data);
  }

  async delete(id: string): Promise<void> {
    await this.api.delete(CONTACT_ROLE_ENDPOINTS.DELETE(id));
  }
}
