import { V1 } from "@/core/config/api-endpoints/_shared";

export const EMPLOYMENT_CONTRACT_ENDPOINTS = {
  STAFF_CONTRACTS: (staffMemberId: string) => `${V1}/employment-contracts/staff/${staffMemberId}`,
  BY_ID: (id: string) => `${V1}/employment-contracts/${id}`,
  EXPIRING: (withinDays?: number) =>
    `${V1}/employment-contracts/expiring${withinDays ? `?withinDays=${withinDays}` : ""}`,
  CREATE: `${V1}/employment-contracts`,
  RENEW: `${V1}/employment-contracts/renew`,
  UPDATE: (id: string) => `${V1}/employment-contracts/${id}`,
  TERMINATE: (id: string) => `${V1}/employment-contracts/${id}/terminate`,
} as const;
