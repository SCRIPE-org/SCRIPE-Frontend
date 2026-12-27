/**
 * CustomerAccountSubscription Service — API calls only
 *
 * Implements ICustomerAccountSubscriptionService with typed request DTOs.
 * TenantId is resolved server-side from JWT context.
 */
import type { IApiService } from "@core/interfaces/api.interface";
import type {
  ICustomerAccountSubscriptionService,
  CustomerAccountSearchDto,
} from "../../domain/interfaces/ICustomerAccountSubscriptionService";
import type {
  CustomerAccountSubscriptionModel,
  CustomerAccountSubscriptionListModel,
} from "../models/CustomerAccountSubscriptionModels";
import type { CreateCustomerAccountSubscriptionRequest } from "../../domain/entities/CustomerAccountSubscriptionRequests";
import type { PagedResult, PaginationParams } from "@core/interfaces/common.interface";
import { buildUrl } from "@/core/config/api-endpoints/_shared";
import { CUSTOMER_ACCOUNT_SUBSCRIPTIONS_ENDPOINTS } from "./customer-account-subscriptions.endpoints";

/**
 * Http API network service for customer account subscription.
 * Maps request properties to core endpoint paths and delegates HTTP client fetching calls.
 */
export class CustomerAccountSubscriptionService implements ICustomerAccountSubscriptionService {
  constructor(private readonly api: IApiService) {}

  async getAll(
    params: PaginationParams & { planId?: string; status?: string },
  ): Promise<PagedResult<CustomerAccountSubscriptionListModel>> {
    const url = buildUrl(CUSTOMER_ACCOUNT_SUBSCRIPTIONS_ENDPOINTS.LIST, {
      page: params.page,
      pageSize: params.pageSize,
      search: params.search || undefined,
      planId: params.planId || undefined,
      status: params.status || undefined,
    });
    return this.api.get<PagedResult<CustomerAccountSubscriptionListModel>>(url);
  }

  async getById(id: string): Promise<CustomerAccountSubscriptionModel> {
    return this.api.get<CustomerAccountSubscriptionModel>(CUSTOMER_ACCOUNT_SUBSCRIPTIONS_ENDPOINTS.BY_ID(id));
  }

  async getCurrentSubscription(): Promise<CustomerAccountSubscriptionModel | null> {
    try {
      return await this.api.get<CustomerAccountSubscriptionModel>(CUSTOMER_ACCOUNT_SUBSCRIPTIONS_ENDPOINTS.CURRENT);
    } catch {
      // 204 No Content → null
      return null;
    }
  }

  async create(data: CreateCustomerAccountSubscriptionRequest): Promise<{ id: string }> {
    return this.api.post<{ id: string }>(CUSTOMER_ACCOUNT_SUBSCRIPTIONS_ENDPOINTS.CREATE, data);
  }

  async cancel(id: string): Promise<void> {
    await this.api.post(CUSTOMER_ACCOUNT_SUBSCRIPTIONS_ENDPOINTS.CANCEL(id), {});
  }

  async cancelCurrent(): Promise<void> {
    await this.api.post(CUSTOMER_ACCOUNT_SUBSCRIPTIONS_ENDPOINTS.CANCEL_CURRENT, {});
  }

  async renew(id: string): Promise<void> {
    await this.api.post(CUSTOMER_ACCOUNT_SUBSCRIPTIONS_ENDPOINTS.RENEW(id), {});
  }

  async changePlan(
    id: string,
    data: { newTenantPlanId: string; billingCycle: string; reason?: string },
  ): Promise<{ id: string }> {
    return this.api.post<{ id: string }>(CUSTOMER_ACCOUNT_SUBSCRIPTIONS_ENDPOINTS.CHANGE_PLAN(id), data);
  }

  /** Search customer accounts for the subscription form. */
  async searchCustomerAccounts(query: string): Promise<CustomerAccountSearchDto[]> {
    const url = buildUrl(CUSTOMER_ACCOUNT_SUBSCRIPTIONS_ENDPOINTS.CUSTOMER_ACCOUNTS_LIST, {
      search: query,
      page: 1,
      pageSize: 20,
    });
    const result = await this.api.get<PagedResult<CustomerAccountSearchDto>>(url);
    return result.items ?? [];
  }
}
