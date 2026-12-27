import { V1 } from "@/core/config/api-endpoints/_shared";

/**
 * Documentation for module export
 */
export const CUSTOMER_ACCOUNT_SUBSCRIPTIONS_ENDPOINTS = {
  LIST: `${V1}/customer-account-subscriptions`,
  BY_ID: (id: string) => `${V1}/customer-account-subscriptions/${id}`,
  CREATE: `${V1}/customer-account-subscriptions`,
  CANCEL: (id: string) => `${V1}/customer-account-subscriptions/${id}/cancel`,
  RENEW: (id: string) => `${V1}/customer-account-subscriptions/${id}/renew`,
  CURRENT: `${V1}/customer-account-subscriptions/current`,
  CANCEL_CURRENT: `${V1}/customer-account-subscriptions/current/cancel`,
  CHANGE_PLAN: (id: string) => `${V1}/customer-account-subscriptions/${id}/change-plan`,
  CUSTOMER_ACCOUNTS_LIST: `${V1}/customer-accounts`,
} as const;
