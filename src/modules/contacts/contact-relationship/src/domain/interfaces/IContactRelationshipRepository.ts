/**
 * IContactRelationshipRepository Interface
 *
 * Defines the contract for ContactRelationship data access.
 */
import type { ContactRelationship } from "../entities/ContactRelationship";

export interface ContactRelationshipListParams {
  page: number;
  pageSize: number;
  search?: string;
  contactId?: string;
}

/**
 * Documentation for module export
 */
export interface IContactRelationshipRepository {
  getAll(params: ContactRelationshipListParams): Promise<{
    items: ContactRelationship[];
    totalCount: number;
    page: number;
    pageSize: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  }>;
  getById(id: string): Promise<ContactRelationship>;
  create(data: Record<string, unknown>): Promise<string>;
  update(id: string, data: Record<string, unknown>): Promise<void>;
  delete(id: string): Promise<void>;
}
