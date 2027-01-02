export type PayrollPeriodStatus = "Open" | "Closed";

export type PayrollRunStatus = "Draft" | "NeedsReview" | "ReadyForApproval" | "Finalized";

export type PayrollPaymentStatus = "NotReported" | "PaymentReported" | "Reconciled";

export type PayrollLineType =
  | "BaseWage"
  | "Allowance"
  | "Bonus"
  | "Commission"
  | "Overtime"
  | "DeductionCandidate"
  | "Adjustment"
  | "EmployeeSocialInsurance"
  | "EmployerSocialInsurance"
  | "IncomeTaxWithholding"
  | "MartyrsFund"
  | "AuthorizedDeduction";

export interface CreatePayrollPeriodRequest {
  year?: number;
  month?: number;
  name?: string;
  periodName?: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  notes?: string;
}

export interface GenerateDraftPayrollRunRequest {
  payrollPeriodId: string;
  title?: string;
  notes?: string;
}

export interface RecalculateDraftPayrollRunRequest {
  reason?: string;
  notes?: string;
}

export interface FinalizePayrollRunRequest {
  notes?: string;
  forceOverrideReviewAlerts?: boolean;
}

export interface RecordPayrollPaymentReferenceRequest {
  referenceNumber: string;
  paymentMethod: string;
  notes?: string;
}

export interface PayrollPeriodModel {
  id: string;
  year?: number;
  month?: number;
  name?: string;
  periodName: string;
  startDate: string;
  endDate: string;
  status: PayrollPeriodStatus;
  notes?: string;
  createdAt?: string;
}

export interface PayrollRunModel {
  id: string;
  payrollPeriodId: string;
  periodName: string;
  title: string;
  status: PayrollRunStatus;
  runNumber: string;
  totalGrossEarnings: number;
  totalNetPay: number;
  totalStaffCount: number;
  needsReviewCount: number;
  calculatedAtUtc: string;
  finalizedAtUtc?: string;
  finalizedBy?: string;
  paymentStatus?: PayrollPaymentStatus;
  paymentReference?: string;
  paymentMethod?: string;
  paymentReportedAtUtc?: string;
  notes?: string;
  isRedacted?: boolean;
  currency?: string;
}

export interface PayrollLineItemModel {
  id: string;
  lineType: PayrollLineType;
  lineName?: string;
  description?: string;
  amount: number;
  rateApplied?: number;
  unitsApplied?: number;
  notes?: string;
  calculationDetails?: string;
  isPendingReview?: boolean;
}

export interface PayrollEmployeeSummaryModel {
  id: string;
  staffMemberId: string;
  staffName: string;
  employeeCode?: string;
  departmentName?: string;
  wageBasis: string;
  payableUnits: number;
  grossEarnings: number;
  employeeStatutoryWithholdings?: number;
  employerStatutoryContributions?: number;
  recordedDeductions?: number;
  netPayable: number;
  requiresReview: boolean;
  reviewNotes?: string;
}

export interface PayrollEmployeeDetailModel {
  id: string;
  payrollRunId: string;
  staffMemberId: string;
  staffName: string;
  employeeCode?: string;
  departmentName?: string;
  wageBasis: string;
  baseWageRate: number;
  payableUnits: number;
  grossEarnings: number;
  employeeStatutoryWithholdings?: number;
  employerStatutoryContributions?: number;
  recordedDeductions?: number;
  netPayable: number;
  requiresReview: boolean;
  reviewNotes?: string;
  calculatedAtUtc: string;
  lineItems: PayrollLineItemModel[];
}

export interface PayrollRunDetailModel extends PayrollRunModel {
  employees: PayrollEmployeeSummaryModel[];
}

export interface EmployeePayslipModel {
  employeeResultId: string;
  payrollRunId: string;
  runNumber: string;
  periodName: string;
  startDate: string;
  endDate: string;
  staffMemberId: string;
  employeeCode: string;
  employeeName: string;
  jobTitle?: string;
  departmentName?: string;
  wageBasis: string;
  baseRate?: number;
  baseEarnings?: number;
  recurringAllowances?: number;
  oneOffEarnings?: number;
  approvedOvertimeEarnings?: number;
  grossEarnings?: number;
  employeeSocialInsurance?: number;
  incomeTaxWithholding?: number;
  martyrsFund?: number;
  authorizedDeductions?: number;
  totalEmployeeWithholdings?: number;
  netPayable?: number;
  employerSocialInsurance?: number;
  runStatus: PayrollRunStatus;
  finalizedAtUtc?: string;
  paymentStatus: PayrollPaymentStatus;
  paymentReference?: string;
  paymentMethod?: string;
  generatedAtUtc: string;
  lineItems: PayrollLineItemModel[];
}
