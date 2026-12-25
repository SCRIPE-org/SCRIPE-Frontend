/**
 * IOrganizationProfileService Interface
 *
 * Defines the contract for OrganizationProfile API operations.
 * Implemented by OrganizationProfileService in the data layer.
 */
import type { OrganizationProfileModel } from "../../data/models/OrganizationProfileModel";

export interface OrganizationProfileListResult {
  items: OrganizationProfileModel[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

/**
 * Documentation for module export
 */
export interface IOrganizationProfileService {
  getAll(params: {
    page: number;
    pageSize: number;
    search?: string;
    contactId?: string;
  }): Promise<OrganizationProfileListResult>;
  getById(id: string): Promise<OrganizationProfileModel>;
  create(data: Record<string, unknown>): Promise<{ id: string }>;
  update(id: string, data: Record<string, unknown>): Promise<void>;
  delete(id: string): Promise<void>;
}
