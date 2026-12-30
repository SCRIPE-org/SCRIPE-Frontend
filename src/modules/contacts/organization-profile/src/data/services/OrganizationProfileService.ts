/**
 * OrganizationProfile Service
 *
 * Handles all API calls for OrganizationProfile.
 * Returns Models (DTOs) - Repository uses Mapper to convert to Entities.
 */
import type { IApiService } from "@core/interfaces/api.interface";
import { buildUrl } from "@/core/config/api-endpoints/_shared";
import { ORGANIZATION_PROFILE_ENDPOINTS } from "./organization-profile.endpoints";
import {
  OrganizationProfileModel,
  type OrganizationProfileJson,
  type OrganizationProfileListResponseJson,
} from "../models/OrganizationProfileModel";
import type {
  IOrganizationProfileService,
  OrganizationProfileListResult,
} from "../../domain/interfaces/IOrganizationProfileService";

/**
 * Service implementation for OrganizationProfile operations
 */
export class OrganizationProfileService implements IOrganizationProfileService {
  constructor(private readonly api: IApiService) {}

  async getAll(params: {
    page: number;
    pageSize: number;
    search?: string;
    contactId?: string;
  }): Promise<OrganizationProfileListResult> {
    const url = buildUrl(ORGANIZATION_PROFILE_ENDPOINTS.LIST, {
      page: params.page,
      pageSize: params.pageSize,
      search: params.search,
      contactId: params.contactId,
    });

    const response = await this.api.get<OrganizationProfileListResponseJson>(url);

    return {
      items: response.items.map((json) => OrganizationProfileModel.fromJson(json)),
      totalCount: response.totalCount,
      page: response.pageNumber,
      pageSize: response.pageSize,
      totalPages: response.totalPages,
      hasNextPage: response.hasNextPage,
      hasPreviousPage: response.hasPreviousPage,
    };
  }

  async getById(id: string): Promise<OrganizationProfileModel> {
    const json = await this.api.get<OrganizationProfileJson>(ORGANIZATION_PROFILE_ENDPOINTS.BY_ID(id));
    return OrganizationProfileModel.fromJson(json);
  }

  async create(data: Record<string, unknown>): Promise<{ id: string }> {
    return this.api.post<{ id: string }>(ORGANIZATION_PROFILE_ENDPOINTS.CREATE, data);
  }

  async update(id: string, data: Record<string, unknown>): Promise<void> {
    await this.api.put(ORGANIZATION_PROFILE_ENDPOINTS.UPDATE(id), data);
  }

  async delete(id: string): Promise<void> {
    await this.api.delete(ORGANIZATION_PROFILE_ENDPOINTS.DELETE(id));
  }
}
