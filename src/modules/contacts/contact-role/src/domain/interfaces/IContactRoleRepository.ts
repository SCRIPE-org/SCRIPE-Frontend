/**
 * IContactRoleRepository Interface
 *
 * Defines the contract for ContactRole data access.
 */
import type { ContactRole } from "../entities/ContactRole";

export interface ContactRoleListParams {
  page: number;
  pageSize: number;
  search?: string;
  contactId?: string;
}

/**
 * Documentation for module export
 */
export interface IContactRoleRepository {
  getAll(params: ContactRoleListParams): Promise<{
    items: ContactRole[];
    totalCount: number;
    page: number;
    pageSize: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  }>;
  getById(id: string): Promise<ContactRole>;
  create(data: Record<string, unknown>): Promise<string>;
  update(id: string, data: Record<string, unknown>): Promise<void>;
  delete(id: string): Promise<void>;
}
