import { V1 } from "@/core/config/api-endpoints/_shared";

export const PERSONAL_RECORD_ENDPOINTS = {
  BY_STAFF_ID: (staffMemberId: string) => `${V1}/staff-personal-records/staff/${staffMemberId}`,
  UPSERT: (staffMemberId: string) => `${V1}/staff-personal-records/staff/${staffMemberId}`,
} as const;
