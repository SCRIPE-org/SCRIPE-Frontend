import { V1 } from "@/core/config/api-endpoints/_shared";

export const PAYROLL_ENDPOINTS = {
  // Periods
  PERIODS: `${V1}/payroll-periods`,
  
  // Runs
  RUNS: `${V1}/payroll-runs`,
  RUN_BY_ID: (id: string) => `${V1}/payroll-runs/${id}`,
  GENERATE_DRAFT_RUN: `${V1}/payroll-runs`,
  RECALCULATE_RUN: (id: string) => `${V1}/payroll-runs/${id}/recalculate`,
  FINALIZE_RUN: (id: string) => `${V1}/payroll-runs/${id}/finalize`,
  RECORD_PAYMENT: (id: string) => `${V1}/payroll-runs/${id}/payment-reference`,
  EMPLOYEE_BREAKDOWN: (runId: string, resultId: string) =>
    `${V1}/payroll-runs/${runId}/employees/${resultId}`,
  PAYSLIP: (runId: string, resultId: string) =>
    `${V1}/payroll-runs/${runId}/employees/${resultId}/payslip`,
} as const;
