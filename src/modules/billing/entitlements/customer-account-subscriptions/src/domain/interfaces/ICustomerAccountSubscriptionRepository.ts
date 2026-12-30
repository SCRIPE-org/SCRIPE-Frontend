/**
 * CustomerAccountSubscription Repository Interface
 * TenantId is resolved server-side from JWT context.
 */
import type { CustomerAccountSubscription } from "../entities/CustomerAccountSubscription";
import type { CreateCustomerAccountSubscriptionRequest } from "../entities/CustomerAccountSubscriptionRequests";
import type { PagedResult, PaginationParams } from "@core/interfaces/common.interface";

/** Lightweight customer account result for the searchable customer account picker in the Create form. */
export interface CustomerAccountSearchResult {
  id: string;
  name: string;
  username: string;
  email: string;
}

/**
 * Repository layer implementing client request queries for i customer account subscription.
 * Calls base API service routines and resolves DTO objects mapping to domain entities.
 */
export interface ICustomerAccountSubscriptionRepository {
  getAll(
    params: PaginationParams & { planId?: string; status?: string },
  ): Promise<PagedResult<CustomerAccountSubscription>>;
  getById(id: string): Promise<CustomerAccountSubscription>;
  getCurrentSubscription(): Promise<CustomerAccountSubscription | null>;
  create(request: CreateCustomerAccountSubscriptionRequest): Promise<string>;
  cancel(id: string): Promise<void>;
  /** Subscriber self-service cancel of the caller's own subscription. */
  cancelCurrent(): Promise<void>;
  renew(id: string): Promise<void>;
  changePlan(
    id: string,
    data: { newTenantPlanId: string; billingCycle: string; reason?: string },
  ): Promise<string>;
  /** Search customer accounts by name or email for the Create form (GAP-3). */
  searchCustomerAccounts(query: string): Promise<CustomerAccountSearchResult[]>;
}
