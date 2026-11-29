import type { IApiService } from "@core/interfaces/api.interface";
import { buildUrl } from "@/core/config/api-endpoints/_shared";
import type {
  CreatePayrollPeriodRequest,
  GenerateDraftPayrollRunRequest,
  RecalculateDraftPayrollRunRequest,
  FinalizePayrollRunRequest,
  RecordPayrollPaymentReferenceRequest,
  PayrollPeriodModel,
  PayrollRunModel,
  PayrollRunDetailModel,
  PayrollEmployeeDetailModel,
  EmployeePayslipModel,
} from "../models/PayrollModels";
import type { IPayrollService } from "../../domain/interfaces/IPayrollService";
import { PAYROLL_ENDPOINTS } from "./payroll.endpoints";

export class PayrollService implements IPayrollService {
  constructor(private readonly api: IApiService) {}

  async getPeriods(): Promise<PayrollPeriodModel[]> {
    return this.api.get<PayrollPeriodModel[]>(PAYROLL_ENDPOINTS.PERIODS);
  }

  async createPeriod(request: CreatePayrollPeriodRequest): Promise<string> {
    const [yStr, mStr] = (request.startDate ?? "").split("-");
    const payload = {
      year: request.year ?? (Number(yStr) || new Date().getUTCFullYear()),
      month: request.month ?? (Number(mStr) || new Date().getUTCMonth() + 1),
      startDate: request.startDate || undefined,
      endDate: request.endDate || undefined,
      name: (request.name ?? request.periodName)?.trim() || undefined,
    };
    const res = await this.api.post<string | { id: string }>(PAYROLL_ENDPOINTS.PERIODS, payload);
    return typeof res === "string" ? res : res.id;
  }

  async getRuns(periodId?: string): Promise<PayrollRunModel[]> {
    const url = buildUrl(PAYROLL_ENDPOINTS.RUNS, { periodId });
    return this.api.get<PayrollRunModel[]>(url);
  }

  async getRunById(id: string): Promise<PayrollRunDetailModel> {
    return this.api.get<PayrollRunDetailModel>(PAYROLL_ENDPOINTS.RUN_BY_ID(id));
  }

  async generateDraftRun(request: GenerateDraftPayrollRunRequest): Promise<string> {
    const noteParts = [request.title?.trim(), request.notes?.trim()].filter(Boolean);
    const payload = {
      payrollPeriodId: request.payrollPeriodId,
      notes: noteParts.length > 0 ? noteParts.join(" - ") : undefined,
    };
    const res = await this.api.post<string | { id: string }>(
      PAYROLL_ENDPOINTS.GENERATE_DRAFT_RUN,
      payload
    );
    return typeof res === "string" ? res : res.id;
  }

  async recalculateRun(id: string, request: RecalculateDraftPayrollRunRequest): Promise<string> {
    const payload = {
      notes: (request.notes ?? request.reason)?.trim() || undefined,
    };
    const res = await this.api.post<string | { id: string }>(
      PAYROLL_ENDPOINTS.RECALCULATE_RUN(id),
      payload
    );
    return typeof res === "string" ? res : res.id;
  }

  async finalizeRun(id: string, request: FinalizePayrollRunRequest): Promise<PayrollRunDetailModel> {
    return this.api.post<PayrollRunDetailModel>(PAYROLL_ENDPOINTS.FINALIZE_RUN(id), request);
  }

  async recordPaymentReference(
    id: string,
    request: RecordPayrollPaymentReferenceRequest
  ): Promise<PayrollRunDetailModel> {
    return this.api.post<PayrollRunDetailModel>(PAYROLL_ENDPOINTS.RECORD_PAYMENT(id), request);
  }

  async getEmployeeBreakdown(
    runId: string,
    employeeResultId: string
  ): Promise<PayrollEmployeeDetailModel> {
    return this.api.get<PayrollEmployeeDetailModel>(
      PAYROLL_ENDPOINTS.EMPLOYEE_BREAKDOWN(runId, employeeResultId)
    );
  }

  async getPayslip(
    runId: string,
    employeeResultId: string
  ): Promise<EmployeePayslipModel> {
    return this.api.get<EmployeePayslipModel>(
      PAYROLL_ENDPOINTS.PAYSLIP(runId, employeeResultId)
    );
  }
}
