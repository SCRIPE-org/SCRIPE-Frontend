/**
 * IContactRelationshipService Interface
 *
 * Defines the contract for ContactRelationship API operations.
 * Implemented by ContactRelationshipService in the data layer.
 */
import type { ContactRelationshipModel } from "../../data/models/ContactRelationshipModel";

export interface ContactRelationshipListResult {
  items: ContactRelationshipModel[];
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
export interface IContactRelationshipService {
  getAll(params: {
    page: number;
    pageSize: number;
    search?: string;
    contactId?: string;
  }): Promise<ContactRelationshipListResult>;
  getById(id: string): Promise<ContactRelationshipModel>;
  create(data: Record<string, unknown>): Promise<{ id: string }>;
  update(id: string, data: Record<string, unknown>): Promise<void>;
  delete(id: string): Promise<void>;
}
