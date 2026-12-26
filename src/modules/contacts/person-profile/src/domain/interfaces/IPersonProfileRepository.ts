/**
 * IPersonProfileRepository Interface
 *
 * Defines the contract for PersonProfile data access.
 */
import type { PersonProfile } from "../entities/PersonProfile";

export interface PersonProfileListParams {
  page: number;
  pageSize: number;
  search?: string;
  contactId?: string;
}

/**
 * Documentation for module export
 */
export interface IPersonProfileRepository {
  getAll(params: PersonProfileListParams): Promise<{
    items: PersonProfile[];
    totalCount: number;
    page: number;
    pageSize: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  }>;
  getById(id: string): Promise<PersonProfile>;
  create(data: Record<string, unknown>): Promise<string>;
  update(id: string, data: Record<string, unknown>): Promise<void>;
  delete(id: string): Promise<void>;
}
