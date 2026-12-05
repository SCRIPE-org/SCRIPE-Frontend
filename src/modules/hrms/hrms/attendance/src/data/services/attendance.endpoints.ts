import { V1 } from "@/core/config/api-endpoints/_shared";

export const ATTENDANCE_ENDPOINTS = {
  RECORDS: `${V1}/attendance-records`,
  RECORD_BY_ID: (id: string) => `${V1}/attendance-records/${id}`,
  RECORD_CREATE: `${V1}/attendance-records`,
  RECORD_UPDATE: (id: string) => `${V1}/attendance-records/${id}`,
  CSV_PREVIEW: `${V1}/attendance-records/import/preview`,
  CSV_IMPORT: `${V1}/attendance-records/import`,

  SCHEDULE_ASSIGNMENTS: `${V1}/schedule-assignments`,
  SCHEDULE_ASSIGNMENT_BY_ID: (id: string) => `${V1}/schedule-assignments/${id}`,
  SCHEDULE_ASSIGNMENTS_BY_STAFF: (staffMemberId: string) =>
    `${V1}/schedule-assignments/staff/${staffMemberId}`,
  SCHEDULE_ASSIGNMENTS_BULK: `${V1}/schedule-assignments/bulk`,

  SHIFT_ASSIGNMENTS: `${V1}/shift-assignments`,
  SHIFT_ASSIGNMENT_BY_ID: (id: string) => `${V1}/shift-assignments/${id}`,
  SHIFT_ASSIGNMENTS_BY_STAFF: (staffMemberId: string) =>
    `${V1}/shift-assignments/staff/${staffMemberId}`,
  SHIFT_ASSIGNMENTS_BULK: `${V1}/shift-assignments/bulk`,

  // Sprint 3: Audited Corrections, Overtime & Reports
  CORRECTIONS: (id: string) => `${V1}/attendance-records/${id}/corrections`,
  OVERTIME_APPROVE: (id: string) => `${V1}/attendance-records/${id}/overtime/approve`,
  CONFIRM_ABSENCE: `${V1}/attendance-records/confirm-absence`,
  PERIOD_SUMMARY: `${V1}/attendance-records/reports/summary`,
} as const;
