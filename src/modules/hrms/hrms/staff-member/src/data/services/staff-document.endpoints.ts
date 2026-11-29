import { V1 } from "@/core/config/api-endpoints/_shared";

export const STAFF_DOCUMENT_ENDPOINTS = {
  BY_STAFF_ID: (staffMemberId: string) => `${V1}/staff-documents/staff/${staffMemberId}`,
  CREATE: `${V1}/staff-documents`,
  DELETE: (id: string) => `${V1}/staff-documents/${id}`,
  DOWNLOAD_SESSION: (id: string) => `${V1}/staff-documents/${id}/download-session`,
} as const;
