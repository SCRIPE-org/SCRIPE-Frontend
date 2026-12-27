/**
 * CustomerAccounts Service — Data Layer
 *
 * HTTP calls via IApiService using local CUSTOMER_ACCOUNTS_ENDPOINTS.
 * Implements all 9 ICustomerAccountsService methods matching CustomerAccountsController.
 */

import type { IApiService } from "@core/interfaces/api.interface";
import { buildUrl } from "@/core/config/api-endpoints/_shared";
import type { ICustomerAccountsService } from "../../domain/interfaces/ICustomerAccountsService";
import type {
  CustomerAccountsListModel,
  CustomerAccountsDetailModel,
} from "../models/CustomerAccountsModel";
import type { UpdateCustomerAccountRequest } from "../../domain/interfaces/ICustomerAccountsRepository";
import { CUSTOMER_ACCOUNTS_ENDPOINTS } from "./customer-accounts.endpoints";

/**
 * Http API network service for customer accounts.
 * Maps request properties to core endpoint paths and delegates HTTP client fetching calls.
 */
export class CustomerAccountsService implements ICustomerAccountsService {
  constructor(private readonly api: IApiService) {}

  async getAll(
    params?: Record<string, unknown>,
  ): Promise<{ items: CustomerAccountsListModel[]; totalCount: number }> {
    const url = buildUrl(CUSTOMER_ACCOUNTS_ENDPOINTS.LIST, params as Record<string, string>);
    return this.api.get<{ items: CustomerAccountsListModel[]; totalCount: number }>(url);
  }

  async getById(id: string): Promise<CustomerAccountsDetailModel> {
    return this.api.get<CustomerAccountsDetailModel>(CUSTOMER_ACCOUNTS_ENDPOINTS.BY_ID(id));
  }

  async update(id: string, data: UpdateCustomerAccountRequest): Promise<void> {
    await this.api.put(CUSTOMER_ACCOUNTS_ENDPOINTS.UPDATE(id), data);
  }

  async delete(id: string): Promise<void> {
    await this.api.delete(CUSTOMER_ACCOUNTS_ENDPOINTS.DELETE(id));
  }

  async setActive(id: string, isActive: boolean): Promise<void> {
    await this.api.patch(CUSTOMER_ACCOUNTS_ENDPOINTS.SET_ACTIVE(id), isActive);
  }

  async unlock(id: string): Promise<void> {
    await this.api.post(CUSTOMER_ACCOUNTS_ENDPOINTS.UNLOCK(id), {});
  }

  async bulkActivate(ids: string[]): Promise<number> {
    return this.api.post<number>(CUSTOMER_ACCOUNTS_ENDPOINTS.BULK.ACTIVATE, ids);
  }

  async bulkDeactivate(ids: string[]): Promise<number> {
    return this.api.post<number>(CUSTOMER_ACCOUNTS_ENDPOINTS.BULK.DEACTIVATE, ids);
  }

  async bulkDelete(ids: string[]): Promise<number> {
    return this.api.post<number>(CUSTOMER_ACCOUNTS_ENDPOINTS.BULK.DELETE, ids);
  }
}
