/**
 * IContactRoleService Interface
 *
 * Defines the contract for ContactRole API operations.
 * Implemented by ContactRoleService in the data layer.
 */
import type { ContactRoleModel } from "../../data/models/ContactRoleModel";

export interface ContactRoleListResult {
  items: ContactRoleModel[];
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
export interface IContactRoleService {
  getAll(params: {
    page: number;
    pageSize: number;
    search?: string;
    contactId?: string;
  }): Promise<ContactRoleListResult>;
  getById(id: string): Promise<ContactRoleModel>;
  create(data: Record<string, unknown>): Promise<{ id: string }>;
  update(id: string, data: Record<string, unknown>): Promise<void>;
  delete(id: string): Promise<void>;
}
