/**
 * PersonProfile Service
 *
 * Handles all API calls for PersonProfile.
 * Returns Models (DTOs) - Repository uses Mapper to convert to Entities.
 */
import type { IApiService } from "@core/interfaces/api.interface";
import { buildUrl } from "@/core/config/api-endpoints/_shared";
import { PERSON_PROFILE_ENDPOINTS } from "./person-profile.endpoints";
import {
  PersonProfileModel,
  type PersonProfileJson,
  type PersonProfileListResponseJson,
} from "../models/PersonProfileModel";
import type {
  IPersonProfileService,
  PersonProfileListResult,
} from "../../domain/interfaces/IPersonProfileService";

/**
 * Service implementation for PersonProfile operations
 */
export class PersonProfileService implements IPersonProfileService {
  constructor(private readonly api: IApiService) {}

  async getAll(params: {
    page: number;
    pageSize: number;
    search?: string;
    contactId?: string;
  }): Promise<PersonProfileListResult> {
    const url = buildUrl(PERSON_PROFILE_ENDPOINTS.LIST, {
      page: params.page,
      pageSize: params.pageSize,
      search: params.search,
      contactId: params.contactId,
    });

    const response = await this.api.get<PersonProfileListResponseJson>(url);

    return {
      items: response.items.map((json) => PersonProfileModel.fromJson(json)),
      totalCount: response.totalCount,
      page: response.pageNumber,
      pageSize: response.pageSize,
      totalPages: response.totalPages,
      hasNextPage: response.hasNextPage,
      hasPreviousPage: response.hasPreviousPage,
    };
  }

  async getById(id: string): Promise<PersonProfileModel> {
    const json = await this.api.get<PersonProfileJson>(PERSON_PROFILE_ENDPOINTS.BY_ID(id));
    return PersonProfileModel.fromJson(json);
  }

  async create(data: Record<string, unknown>): Promise<{ id: string }> {
    return this.api.post<{ id: string }>(PERSON_PROFILE_ENDPOINTS.CREATE, data);
  }

  async update(id: string, data: Record<string, unknown>): Promise<void> {
    await this.api.put(PERSON_PROFILE_ENDPOINTS.UPDATE(id), data);
  }

  async delete(id: string): Promise<void> {
    await this.api.delete(PERSON_PROFILE_ENDPOINTS.DELETE(id));
  }
}
