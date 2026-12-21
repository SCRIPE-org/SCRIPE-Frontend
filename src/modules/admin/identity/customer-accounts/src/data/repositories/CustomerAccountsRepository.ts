/**
 * CustomerAccounts Repository — Data Layer
 *
 * Wraps service + uses mapper → returns domain entities.
 * Implements all ICustomerAccountsRepository methods.
 */

import type {
  ICustomerAccountsRepository,
  UpdateCustomerAccountRequest,
} from "../../domain/interfaces/ICustomerAccountsRepository";
import type { ICustomerAccountsService } from "../../domain/interfaces/ICustomerAccountsService";
import { CustomerAccountsMapper } from "../mappers/CustomerAccountsMapper";
import type { CustomerAccountsEntity } from "../../domain/entities/CustomerAccountsEntity";

/**
 * Repository layer implementing client request queries for customer accounts.
 * Calls base API service routines and resolves DTO objects mapping to domain entities.
 */
export class CustomerAccountsRepository implements ICustomerAccountsRepository {
  constructor(private readonly service: ICustomerAccountsService) {}

  async getAll(
    params?: Record<string, unknown>,
  ): Promise<{ items: CustomerAccountsEntity[]; totalCount: number }> {
    const result = await this.service.getAll(params);
    return {
      items: (result.items || []).map(CustomerAccountsMapper.toEntity),
      totalCount: result.totalCount ?? 0,
    };
  }

  async getById(id: string): Promise<CustomerAccountsEntity> {
    const result = await this.service.getById(id);
    return CustomerAccountsMapper.toDetailEntity(result);
  }

  async update(id: string, data: UpdateCustomerAccountRequest): Promise<void> {
    await this.service.update(id, data);
  }

  async delete(id: string): Promise<void> {
    await this.service.delete(id);
  }

  async setActive(id: string, isActive: boolean): Promise<void> {
    await this.service.setActive(id, isActive);
  }

  async unlock(id: string): Promise<void> {
    await this.service.unlock(id);
  }

  async bulkActivate(ids: string[]): Promise<number> {
    return this.service.bulkActivate(ids);
  }

  async bulkDeactivate(ids: string[]): Promise<number> {
    return this.service.bulkDeactivate(ids);
  }

  async bulkDelete(ids: string[]): Promise<number> {
    return this.service.bulkDelete(ids);
  }
}
