import { V1 } from "@/core/config/api-endpoints/_shared";

/**
 * Documentation for module export
 */
export const CUSTOMER_ACCOUNTS_ENDPOINTS = {
  LIST: `${V1}/customer-accounts`,
  BY_ID: (id: string) => `${V1}/customer-accounts/${id}`,
  UPDATE: (id: string) => `${V1}/customer-accounts/${id}`,
  DELETE: (id: string) => `${V1}/customer-accounts/${id}`,
  SET_ACTIVE: (id: string) => `${V1}/customer-accounts/${id}/active`,
  UNLOCK: (id: string) => `${V1}/customer-accounts/${id}/unlock`,
  BULK: {
    ACTIVATE: `${V1}/customer-accounts/bulk/activate`,
    DEACTIVATE: `${V1}/customer-accounts/bulk/deactivate`,
    DELETE: `${V1}/customer-accounts/bulk/delete`,
    ACTIVATE_ALL: `${V1}/customer-accounts/bulk/activate-all`,
    DEACTIVATE_ALL: `${V1}/customer-accounts/bulk/deactivate-all`,
    DELETE_ALL: `${V1}/customer-accounts/bulk/delete-all`,
  },
} as const;
