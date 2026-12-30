/**
 * IContactPointService Interface
 *
 * Defines the contract for ContactPoint API operations.
 * Implemented by ContactPointService in the data layer.
 */
import type { ContactPointModel } from "../../data/models/ContactPointModel";

export interface ContactPointListResult {
  items: ContactPointModel[];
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
export interface IContactPointService {
  getAll(params: {
    page: number;
    pageSize: number;
    search?: string;
    contactId?: string;
  }): Promise<ContactPointListResult>;
  getById(id: string): Promise<ContactPointModel>;
  create(data: Record<string, unknown>, idempotencyKey?: string): Promise<{ id: string }>;
  update(id: string, data: Record<string, unknown>): Promise<void>;
  delete(id: string): Promise<void>;
}
