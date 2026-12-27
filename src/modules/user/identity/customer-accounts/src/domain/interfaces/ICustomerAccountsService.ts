import type {
  CustomerAccountsListModel,
  CustomerAccountsDetailModel,
} from "../../data/models/CustomerAccountsModel";
import type { UpdateCustomerAccountRequest } from "./ICustomerAccountsRepository";

/** Customer management operations exposed by the admin portal. */
export interface ICustomerAccountsService {
  /** GET /api/v1/customer-accounts — paginated list */
  getAll(
    params?: Record<string, unknown>,
  ): Promise<{ items: CustomerAccountsListModel[]; totalCount: number }>;

  /** GET /api/v1/customer-accounts/{id} — full detail */
  getById(id: string): Promise<CustomerAccountsDetailModel>;

  /** PUT /api/v1/customer-accounts/{id} — update profile */
  update(id: string, data: UpdateCustomerAccountRequest): Promise<void>;

  /** DELETE /api/v1/customer-accounts/{id} — soft delete */
  delete(id: string): Promise<void>;

  /** PATCH /api/v1/customer-accounts/{id}/active — toggle active status */
  setActive(id: string, isActive: boolean): Promise<void>;

  /** POST /api/v1/customer-accounts/{id}/unlock — unlock locked account */
  unlock(id: string): Promise<void>;

  /** POST /api/v1/customer-accounts/bulk/activate — activate selected */
  bulkActivate(ids: string[]): Promise<number>;

  /** POST /api/v1/customer-accounts/bulk/deactivate — deactivate selected */
  bulkDeactivate(ids: string[]): Promise<number>;

  /** POST /api/v1/customer-accounts/bulk/delete — delete selected */
  bulkDelete(ids: string[]): Promise<number>;
}
