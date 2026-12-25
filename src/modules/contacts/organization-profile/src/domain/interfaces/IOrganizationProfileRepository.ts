/**
 * IOrganizationProfileRepository Interface
 *
 * Defines the contract for OrganizationProfile data access.
 */
import type { OrganizationProfile } from "../entities/OrganizationProfile";

export interface OrganizationProfileListParams {
  page: number;
  pageSize: number;
  search?: string;
  contactId?: string;
}

/**
 * Documentation for module export
 */
export interface IOrganizationProfileRepository {
  getAll(params: OrganizationProfileListParams): Promise<{
    items: OrganizationProfile[];
    totalCount: number;
    page: number;
    pageSize: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  }>;
  getById(id: string): Promise<OrganizationProfile>;
  create(data: Record<string, unknown>): Promise<string>;
  update(id: string, data: Record<string, unknown>): Promise<void>;
  delete(id: string): Promise<void>;
}
