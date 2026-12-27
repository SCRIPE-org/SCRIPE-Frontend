/**
 * CustomerAccountSubscription Repository — uses Service + Mapper
 *
 * Repository calls Service (typed DTOs), maps results to Entities.
 * NEVER imports IApiService or API_ENDPOINTS directly.
 *
 * TenantId is resolved server-side from JWT context.
 */
import type {
  ICustomerAccountSubscriptionRepository,
  CustomerAccountSearchResult,
} from "../../domain/interfaces/ICustomerAccountSubscriptionRepository";
import type { CustomerAccountSubscription } from "../../domain/entities/CustomerAccountSubscription";
import type { CreateCustomerAccountSubscriptionRequest } from "../../domain/entities/CustomerAccountSubscriptionRequests";
import { CustomerAccountSubscriptionMapper } from "../mappers/CustomerAccountSubscriptionMapper";
import type { ICustomerAccountSubscriptionService } from "../../domain/interfaces/ICustomerAccountSubscriptionService";
import type { PagedResult, PaginationParams } from "@core/interfaces/common.interface";

/**
 * Repository layer implementing client request queries for customer account subscription.
 * Calls base API service routines and resolves DTO objects mapping to domain entities.
 */
export class CustomerAccountSubscriptionRepository implements ICustomerAccountSubscriptionRepository {
  constructor(private readonly service: ICustomerAccountSubscriptionService) {}

  async getAll(
    params: PaginationParams & { planId?: string; status?: string },
  ): Promise<PagedResult<CustomerAccountSubscription>> {
    const result = await this.service.getAll(params);
    return {
      items: result.items.map((m) => CustomerAccountSubscriptionMapper.toEntityFromList(m)),
      totalCount: result.totalCount,
      pageNumber: result.pageNumber,
      pageSize: result.pageSize,
      totalPages: result.totalPages,
      hasNextPage: result.hasNextPage,
      hasPreviousPage: result.hasPreviousPage,
    };
  }

  async getById(id: string): Promise<CustomerAccountSubscription> {
    const model = await this.service.getById(id);
    return CustomerAccountSubscriptionMapper.toEntity(model);
  }

  async getCurrentSubscription(): Promise<CustomerAccountSubscription | null> {
    const model = await this.service.getCurrentSubscription();
    return model ? CustomerAccountSubscriptionMapper.toEntity(model) : null;
  }

  async create(request: CreateCustomerAccountSubscriptionRequest): Promise<string> {
    const response = await this.service.create(request);
    return response.id;
  }

  async cancel(id: string): Promise<void> {
    await this.service.cancel(id);
  }

  async cancelCurrent(): Promise<void> {
    await this.service.cancelCurrent();
  }

  async renew(id: string): Promise<void> {
    await this.service.renew(id);
  }

  async changePlan(
    id: string,
    data: { newTenantPlanId: string; billingCycle: string; reason?: string },
  ): Promise<string> {
    const response = await this.service.changePlan(id, data);
    return response.id;
  }

  /**
   * Search customer accounts by name or email for the Create form.
   * Delegates to Service (which makes the actual HTTP call).
   */
  async searchCustomerAccounts(query: string): Promise<CustomerAccountSearchResult[]> {
    const dtos = await this.service.searchCustomerAccounts(query);
    return dtos.map((account) => ({
      id: account.id,
      name: [account.firstName?.trim(), account.lastName?.trim()].filter(Boolean).join(" "),
      username: account.username.trim(),
      email: account.email?.trim() ?? "",
    }));
  }
}
