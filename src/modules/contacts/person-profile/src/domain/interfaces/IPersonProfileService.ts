/**
 * IPersonProfileService Interface
 *
 * Defines the contract for PersonProfile API operations.
 * Implemented by PersonProfileService in the data layer.
 */
import type { PersonProfileModel } from "../../data/models/PersonProfileModel";

export interface PersonProfileListResult {
  items: PersonProfileModel[];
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
export interface IPersonProfileService {
  getAll(params: {
    page: number;
    pageSize: number;
    search?: string;
    contactId?: string;
  }): Promise<PersonProfileListResult>;
  getById(id: string): Promise<PersonProfileModel>;
  create(data: Record<string, unknown>): Promise<{ id: string }>;
  update(id: string, data: Record<string, unknown>): Promise<void>;
  delete(id: string): Promise<void>;
}
