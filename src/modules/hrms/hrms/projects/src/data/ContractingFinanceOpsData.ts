import type { IApiService } from "@core/interfaces/api.interface";
import { V1 } from "@core/config/api-endpoints/_shared";

export interface DailyWageEntryDto {
  id: string;
  staffMemberId: string;
  employeeCode: string;
  staffMemberName: string;
  tradeSpecialty?: string | null;
  projectId?: string | null;
  projectName?: string | null;
  constructionSiteId?: string | null;
  constructionSiteName?: string | null;
  workDate: string;
  payableUnits: number;
  dailyRate?: number | null;
  overtimeUnits: number;
  overtimeRate?: number | null;
  totalAmount?: number | null;
  currency: string;
  status: number;
  payrollRunId?: string | null;
  approvedBy?: string | null;
  approvedAtUtc?: string | null;
  rejectionReason?: string | null;
  notes?: string | null;
  isRedacted: boolean;
}

export interface DailyWageSummaryDto {
  totalEntries: number;
  approvedEntries: number;
  pendingEntries: number;
  paidEntries: number;
  totalPayableUnits: number;
  totalOvertimeUnits: number;
  totalAmount?: number | null;
  currency: string;
  isRedacted: boolean;
}

export interface ProjectLabourCostBatchDto {
  id: string;
  payrollRunId: string;
  runNumber: string;
  payrollPeriodId: string;
  periodName: string;
  year: number;
  month: number;
  status: number;
  totalPayrollCost?: number | null;
  totalAllocatedCost?: number | null;
  totalUnallocatedCost?: number | null;
  reconciliationVariance: number;
  currency: string;
  generatedAtUtc: string;
  generatedBy?: string | null;
  finalizedAtUtc?: string | null;
  finalizedBy?: string | null;
  notes?: string | null;
  isRedacted: boolean;
}

export interface ProjectLabourCostLineDto {
  id: string;
  staffMemberId: string;
  employeeCode: string;
  staffMemberName: string;
  projectId?: string | null;
  projectCode?: string | null;
  projectName?: string | null;
  constructionSiteId?: string | null;
  constructionSiteName?: string | null;
  allocationBasis: number;
  allocationRatio: number;
  workDaysOrUnits: number;
  grossWageAmount?: number | null;
  employerSocialInsuranceAmount?: number | null;
  totalAllocatedAmount?: number | null;
  notes?: string | null;
}

export interface ProjectCostBreakdownRowDto {
  projectId?: string | null;
  projectCode: string;
  projectName: string;
  isUnallocated: boolean;
  workerCount: number;
  totalWorkUnits: number;
  grossWageAmount?: number | null;
  employerSocialInsuranceAmount?: number | null;
  totalCost?: number | null;
  sharePercentage: number;
}

export interface ProjectLabourCostBatchDetailDto {
  batch: ProjectLabourCostBatchDto;
  lines: ProjectLabourCostLineDto[];
  projectBreakdown: ProjectCostBreakdownRowDto[];
}

export interface IContractingFinanceOpsRepository {
  // Daily Wages
  listDailyWages(params?: { projectId?: string; status?: number }): Promise<DailyWageEntryDto[]>;
  getDailyWageSummary(projectId?: string): Promise<DailyWageSummaryDto>;
  createDailyWage(payload: Record<string, unknown>): Promise<DailyWageEntryDto>;
  submitDailyWage(id: string): Promise<DailyWageEntryDto>;
  approveDailyWage(id: string): Promise<DailyWageEntryDto>;
  rejectDailyWage(id: string, reason: string): Promise<DailyWageEntryDto>;
  // Project Costs
  listCostBatches(): Promise<ProjectLabourCostBatchDto[]>;
  getCostBatchDetail(id: string): Promise<ProjectLabourCostBatchDetailDto>;
  generateCostBatch(payrollRunId: string, notes?: string): Promise<ProjectLabourCostBatchDetailDto>;
  finalizeCostBatch(id: string, notes?: string): Promise<ProjectLabourCostBatchDetailDto>;
  exportCostBatchCsv(id: string): Promise<Blob>;
  // Advances, Penalties, Custody
  listAdvances(status?: number): Promise<Record<string, unknown>[]>;
  createAdvance(payload: Record<string, unknown>): Promise<Record<string, unknown>>;
  submitAdvance(id: string): Promise<Record<string, unknown>>;
  approveAdvance(id: string): Promise<Record<string, unknown>>;
  rejectAdvance(id: string, reason: string): Promise<Record<string, unknown>>;
  disburseAdvance(id: string, disbursementReference?: string, disbursementMethod?: string): Promise<Record<string, unknown>>;
  cancelAdvance(id: string): Promise<Record<string, unknown>>;
  listPenalties(status?: number): Promise<Record<string, unknown>[]>;
  createPenalty(payload: Record<string, unknown>): Promise<Record<string, unknown>>;
  approvePenalty(id: string): Promise<Record<string, unknown>>;
  rejectPenalty(id: string, reason: string): Promise<Record<string, unknown>>;
  waivePenalty(id: string, reason?: string): Promise<Record<string, unknown>>;
  listCustody(outstandingOnly?: boolean): Promise<Record<string, unknown>[]>;
  issueCustody(payload: Record<string, unknown>): Promise<Record<string, unknown>>;
  returnCustody(id: string, payload: Record<string, unknown>): Promise<Record<string, unknown>>;
  // Statutory Compliance
  getSocialInsuranceReport(payrollRunId: string): Promise<Record<string, unknown>>;
  exportSocialInsurance(payrollRunId: string, format: "csv" | "xlsx" | "pdf"): Promise<Blob>;
  getIncomeTaxReport(payrollRunId: string): Promise<Record<string, unknown>>;
  exportIncomeTax(payrollRunId: string, format: "csv" | "xlsx" | "pdf"): Promise<Blob>;
  // Bank Payment Files
  previewBankFile(payrollRunId: string): Promise<Record<string, unknown>>;
  listBankBatches(): Promise<Record<string, unknown>[]>;
  generateBankBatch(payrollRunId: string, format: number): Promise<Record<string, unknown>>;
  downloadBankBatch(id: string, format: "csv" | "xlsx"): Promise<Blob>;
  voidBankBatch(id: string, reason: string): Promise<Record<string, unknown>>;
}

export class ContractingFinanceOpsService {
  constructor(private readonly api: IApiService) {}

  listDailyWages(params?: { projectId?: string; status?: number }) {
    const q = new URLSearchParams();
    if (params?.projectId) q.set("projectId", params.projectId);
    if (params?.status !== undefined) q.set("status", String(params.status));
    const qs = q.toString();
    return this.api.get<DailyWageEntryDto[]>(`${V1}/daily-wages${qs ? `?${qs}` : ""}`);
  }
  getDailyWageSummary(projectId?: string) {
    return this.api.get<DailyWageSummaryDto>(`${V1}/daily-wages/summary${projectId ? `?projectId=${encodeURIComponent(projectId)}` : ""}`);
  }
  createDailyWage(payload: Record<string, unknown>) { return this.api.post<DailyWageEntryDto>(`${V1}/daily-wages`, payload); }
  submitDailyWage(id: string) { return this.api.post<DailyWageEntryDto>(`${V1}/daily-wages/${encodeURIComponent(id)}/submit`, {}); }
  approveDailyWage(id: string) { return this.api.post<DailyWageEntryDto>(`${V1}/daily-wages/${encodeURIComponent(id)}/approve`, {}); }
  rejectDailyWage(id: string, reason: string) { return this.api.post<DailyWageEntryDto>(`${V1}/daily-wages/${encodeURIComponent(id)}/reject`, { reason }); }

  listCostBatches() { return this.api.get<ProjectLabourCostBatchDto[]>(`${V1}/project-cost-allocations`); }
  getCostBatchDetail(id: string) { return this.api.get<ProjectLabourCostBatchDetailDto>(`${V1}/project-cost-allocations/${encodeURIComponent(id)}`); }
  generateCostBatch(payrollRunId: string, notes?: string) { return this.api.post<ProjectLabourCostBatchDetailDto>(`${V1}/project-cost-allocations/generate`, { payrollRunId, notes }); }
  finalizeCostBatch(id: string, notes?: string) { return this.api.post<ProjectLabourCostBatchDetailDto>(`${V1}/project-cost-allocations/${encodeURIComponent(id)}/finalize`, { notes }); }
  exportCostBatchCsv(id: string) { return this.api.get<Blob>(`${V1}/project-cost-allocations/${encodeURIComponent(id)}/export`, { responseType: "blob" }); }

  listAdvances(status?: number) { return this.api.get<Record<string, unknown>[]>(`${V1}/employee-advances${status !== undefined ? `?status=${status}` : ""}`); }
  createAdvance(payload: Record<string, unknown>) { return this.api.post<Record<string, unknown>>(`${V1}/employee-advances`, payload); }
  submitAdvance(id: string) { return this.api.post<Record<string, unknown>>(`${V1}/employee-advances/${encodeURIComponent(id)}/submit`, {}); }
  approveAdvance(id: string) { return this.api.post<Record<string, unknown>>(`${V1}/employee-advances/${encodeURIComponent(id)}/approve`, {}); }
  rejectAdvance(id: string, reason: string) { return this.api.post<Record<string, unknown>>(`${V1}/employee-advances/${encodeURIComponent(id)}/reject`, { reason }); }
  disburseAdvance(id: string, disbursementReference?: string, disbursementMethod = "BankTransfer") { return this.api.post<Record<string, unknown>>(`${V1}/employee-advances/${encodeURIComponent(id)}/disburse`, { disbursementReference, disbursementMethod }); }
  cancelAdvance(id: string) { return this.api.post<Record<string, unknown>>(`${V1}/employee-advances/${encodeURIComponent(id)}/cancel`, {}); }

  listPenalties(status?: number) { return this.api.get<Record<string, unknown>[]>(`${V1}/employee-penalties${status !== undefined ? `?status=${status}` : ""}`); }
  createPenalty(payload: Record<string, unknown>) { return this.api.post<Record<string, unknown>>(`${V1}/employee-penalties`, payload); }
  approvePenalty(id: string) { return this.api.post<Record<string, unknown>>(`${V1}/employee-penalties/${encodeURIComponent(id)}/approve`, {}); }
  rejectPenalty(id: string, reason: string) { return this.api.post<Record<string, unknown>>(`${V1}/employee-penalties/${encodeURIComponent(id)}/reject`, { reason }); }
  waivePenalty(id: string, reason?: string) { return this.api.post<Record<string, unknown>>(`${V1}/employee-penalties/${encodeURIComponent(id)}/waive`, { reason: reason ?? "" }); }

  listCustody(outstandingOnly?: boolean) { return this.api.get<Record<string, unknown>[]>(`${V1}/employee-custody${outstandingOnly ? "?outstandingOnly=true" : ""}`); }
  issueCustody(payload: Record<string, unknown>) { return this.api.post<Record<string, unknown>>(`${V1}/employee-custody`, payload); }
  returnCustody(id: string, payload: Record<string, unknown>) { return this.api.post<Record<string, unknown>>(`${V1}/employee-custody/${encodeURIComponent(id)}/return`, payload); }

  getSocialInsuranceReport(payrollRunId: string) { return this.api.get<Record<string, unknown>>(`${V1}/statutory-compliance/social-insurance?payrollRunId=${encodeURIComponent(payrollRunId)}`); }
  exportSocialInsurance(payrollRunId: string, format: "csv" | "xlsx" | "pdf") { return this.api.get<Blob>(`${V1}/statutory-compliance/social-insurance/export?payrollRunId=${encodeURIComponent(payrollRunId)}&format=${format}`, { responseType: "blob" }); }
  getIncomeTaxReport(payrollRunId: string) { return this.api.get<Record<string, unknown>>(`${V1}/statutory-compliance/income-tax?payrollRunId=${encodeURIComponent(payrollRunId)}`); }
  exportIncomeTax(payrollRunId: string, format: "csv" | "xlsx" | "pdf") { return this.api.get<Blob>(`${V1}/statutory-compliance/income-tax/export?payrollRunId=${encodeURIComponent(payrollRunId)}&format=${format}`, { responseType: "blob" }); }

  previewBankFile(payrollRunId: string) { return this.api.get<Record<string, unknown>>(`${V1}/payroll-bank-files/preview?payrollRunId=${encodeURIComponent(payrollRunId)}`); }
  listBankBatches() { return this.api.get<Record<string, unknown>[]>(`${V1}/payroll-bank-files/batches`); }
  generateBankBatch(payrollRunId: string, format: number) { return this.api.post<Record<string, unknown>>(`${V1}/payroll-bank-files/generate`, { payrollRunId, format }); }
  downloadBankBatch(id: string, format: "csv" | "xlsx") { return this.api.get<Blob>(`${V1}/payroll-bank-files/batches/${encodeURIComponent(id)}/download?format=${format}`, { responseType: "blob" }); }
  voidBankBatch(id: string, reason: string) { return this.api.post<Record<string, unknown>>(`${V1}/payroll-bank-files/batches/${encodeURIComponent(id)}/void`, { reason }); }
}

export class ContractingFinanceOpsRepository implements IContractingFinanceOpsRepository {
  constructor(private readonly s: ContractingFinanceOpsService) {}
  listDailyWages(p?: { projectId?: string; status?: number }) { return this.s.listDailyWages(p); }
  getDailyWageSummary(projectId?: string) { return this.s.getDailyWageSummary(projectId); }
  createDailyWage(payload: Record<string, unknown>) { return this.s.createDailyWage(payload); }
  submitDailyWage(id: string) { return this.s.submitDailyWage(id); }
  approveDailyWage(id: string) { return this.s.approveDailyWage(id); }
  rejectDailyWage(id: string, reason: string) { return this.s.rejectDailyWage(id, reason); }
  listCostBatches() { return this.s.listCostBatches(); }
  getCostBatchDetail(id: string) { return this.s.getCostBatchDetail(id); }
  generateCostBatch(payrollRunId: string, notes?: string) { return this.s.generateCostBatch(payrollRunId, notes); }
  finalizeCostBatch(id: string, notes?: string) { return this.s.finalizeCostBatch(id, notes); }
  exportCostBatchCsv(id: string) { return this.s.exportCostBatchCsv(id); }
  listAdvances(status?: number) { return this.s.listAdvances(status); }
  createAdvance(payload: Record<string, unknown>) { return this.s.createAdvance(payload); }
  submitAdvance(id: string) { return this.s.submitAdvance(id); }
  approveAdvance(id: string) { return this.s.approveAdvance(id); }
  rejectAdvance(id: string, reason: string) { return this.s.rejectAdvance(id, reason); }
  disburseAdvance(id: string, r?: string, m?: string) { return this.s.disburseAdvance(id, r, m); }
  cancelAdvance(id: string) { return this.s.cancelAdvance(id); }
  listPenalties(status?: number) { return this.s.listPenalties(status); }
  createPenalty(payload: Record<string, unknown>) { return this.s.createPenalty(payload); }
  approvePenalty(id: string) { return this.s.approvePenalty(id); }
  rejectPenalty(id: string, reason: string) { return this.s.rejectPenalty(id, reason); }
  waivePenalty(id: string, reason?: string) { return this.s.waivePenalty(id, reason); }
  listCustody(o?: boolean) { return this.s.listCustody(o); }
  issueCustody(payload: Record<string, unknown>) { return this.s.issueCustody(payload); }
  returnCustody(id: string, payload: Record<string, unknown>) { return this.s.returnCustody(id, payload); }
  getSocialInsuranceReport(id: string) { return this.s.getSocialInsuranceReport(id); }
  exportSocialInsurance(id: string, fmt: "csv" | "xlsx" | "pdf") { return this.s.exportSocialInsurance(id, fmt); }
  getIncomeTaxReport(id: string) { return this.s.getIncomeTaxReport(id); }
  exportIncomeTax(id: string, fmt: "csv" | "xlsx" | "pdf") { return this.s.exportIncomeTax(id, fmt); }
  previewBankFile(id: string) { return this.s.previewBankFile(id); }
  listBankBatches() { return this.s.listBankBatches(); }
  generateBankBatch(id: string, fmt: number) { return this.s.generateBankBatch(id, fmt); }
  downloadBankBatch(id: string, fmt: "csv" | "xlsx") { return this.s.downloadBankBatch(id, fmt); }
  voidBankBatch(id: string, reason: string) { return this.s.voidBankBatch(id, reason); }
}
