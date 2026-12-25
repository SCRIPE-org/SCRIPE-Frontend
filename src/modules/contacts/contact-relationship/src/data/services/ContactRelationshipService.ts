/**
 * ContactRelationship Service
 *
 * Handles all API calls for ContactRelationship.
 * Returns Models (DTOs) - Repository uses Mapper to convert to Entities.
 */
import type { IApiService } from "@core/interfaces/api.interface";
import { buildUrl } from "@/core/config/api-endpoints/_shared";
import { CONTACT_RELATIONSHIP_ENDPOINTS } from "./contact-relationship.endpoints";
import {
  ContactRelationshipModel,
  type ContactRelationshipJson,
  type ContactRelationshipListResponseJson,
} from "../models/ContactRelationshipModel";
import type {
  IContactRelationshipService,
  ContactRelationshipListResult,
} from "../../domain/interfaces/IContactRelationshipService";

/**
 * Service implementation for ContactRelationship operations
 */
export class ContactRelationshipService implements IContactRelationshipService {
  constructor(private readonly api: IApiService) {}

  async getAll(params: {
    page: number;
    pageSize: number;
    search?: string;
    contactId?: string;
  }): Promise<ContactRelationshipListResult> {
    const url = buildUrl(CONTACT_RELATIONSHIP_ENDPOINTS.LIST, {
      page: params.page,
      pageSize: params.pageSize,
      search: params.search,
      contactId: params.contactId,
    });

    const response = await this.api.get<ContactRelationshipListResponseJson>(url);

    return {
      items: response.items.map((json) => ContactRelationshipModel.fromJson(json)),
      totalCount: response.totalCount,
      page: response.pageNumber,
      pageSize: response.pageSize,
      totalPages: response.totalPages,
      hasNextPage: response.hasNextPage,
      hasPreviousPage: response.hasPreviousPage,
    };
  }

  async getById(id: string): Promise<ContactRelationshipModel> {
    const json = await this.api.get<ContactRelationshipJson>(CONTACT_RELATIONSHIP_ENDPOINTS.BY_ID(id));
    return ContactRelationshipModel.fromJson(json);
  }

  async create(data: Record<string, unknown>): Promise<{ id: string }> {
    return this.api.post<{ id: string }>(CONTACT_RELATIONSHIP_ENDPOINTS.CREATE, data);
  }

  async update(id: string, data: Record<string, unknown>): Promise<void> {
    await this.api.put(CONTACT_RELATIONSHIP_ENDPOINTS.UPDATE(id), data);
  }

  async delete(id: string): Promise<void> {
    await this.api.delete(CONTACT_RELATIONSHIP_ENDPOINTS.DELETE(id));
  }
}
