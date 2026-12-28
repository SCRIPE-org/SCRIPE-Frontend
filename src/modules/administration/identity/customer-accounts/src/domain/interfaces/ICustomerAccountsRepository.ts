/**
 * ICustomerAccountsRepository — Domain Interface
 *
 * Repository contract returning domain entities (not DTOs).
 * Used by the presentation layer via DI.
 */

import type { CustomerAccountsEntity } from "../entities/CustomerAccountsEntity";

/**
 * Interface defining property specifications, keys types, and structural contract rules for update customerAccount request.
 */
export interface UpdateCustomerAccountRequest {
  firstName?: string | null;
  lastName?: string | null;
  middleName?: string | null;
  birthDate?: string | null;
  gender?: number | null;
  country?: string | null;
  government?: string | null;
  city?: string | null;
  notes?: string | null;
}

/**
 * Repository layer implementing client request queries for i customerAccounts.
 * Calls base API service routines and resolves DTO objects mapping to domain entities.
 */
export interface ICustomerAccountsRepository {
  /** Get paginated list of customerAccounts */
  getAll(
    params?: Record<string, unknown>,
  ): Promise<{ items: CustomerAccountsEntity[]; totalCount: number }>;

  /** Get full customerAccount detail by ID */
  getById(id: string): Promise<CustomerAccountsEntity>;

  /** Update customerAccount profile */
  update(id: string, data: UpdateCustomerAccountRequest): Promise<void>;

  /** Soft delete customerAccount */
  delete(id: string): Promise<void>;

  /** Toggle active status */
  setActive(id: string, isActive: boolean): Promise<void>;

  /** Unlock locked account */
  unlock(id: string): Promise<void>;

  /** Bulk activate selected customerAccounts */
  bulkActivate(ids: string[]): Promise<number>;

  /** Bulk deactivate selected customerAccounts */
  bulkDeactivate(ids: string[]): Promise<number>;

  /** Bulk delete selected customerAccounts */
  bulkDelete(ids: string[]): Promise<number>;
}
