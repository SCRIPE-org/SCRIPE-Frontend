/**
 * CustomerAccountSubscription Service Interface
 *
 * Defines the contract for customer-account-subscription API operations.
 * Implemented by CustomerAccountSubscriptionService in the data layer.
 *
 * TenantId is resolved server-side from JWT context.
 */
import type {
  CustomerAccountSubscriptionModel,
  CustomerAccountSubscriptionListModel,
} from "../../data/models/CustomerAccountSubscriptionModels";
import type { CreateCustomerAccountSubscriptionRequest } from "../entities/CustomerAccountSubscriptionRequests";
import type { PagedResult, PaginationParams } from "@core/interfaces/common.interface";

/** CustomerAccountListResponse returned by the subscription account search. */
export interface CustomerAccountSearchDto {
  id: string;
  username: string;
  firstName: string | null;
  lastName: string | null;
  email: string | null;
  isActive: boolean;
}

/**
 * Http API network service for i customer account subscription.
 * Maps request properties to core endpoint paths and delegates HTTP client fetching calls.
 */
export interface ICustomerAccountSubscriptionService {
  getAll(
    params: PaginationParams & { planId?: string; status?: string },
  ): Promise<PagedResult<CustomerAccountSubscriptionListModel>>;
  getById(id: string): Promise<CustomerAccountSubscriptionModel>;
  getCurrentSubscription(): Promise<CustomerAccountSubscriptionModel | null>;
  create(data: CreateCustomerAccountSubscriptionRequest): Promise<{ id: string }>;
  cancel(id: string): Promise<void>;
  /** Subscriber self-service cancel of the caller's own subscription (no id needed — resolved server-side). */
  cancelCurrent(): Promise<void>;
  renew(id: string): Promise<void>;
  changePlan(
    id: string,
    data: { newTenantPlanId: string; billingCycle: string; reason?: string },
  ): Promise<{ id: string }>;
  /** Search customer accounts by name or email for the Create form. */
  searchCustomerAccounts(query: string): Promise<CustomerAccountSearchDto[]>;
}
