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
} from "../../data/models/PayrollModels";

export interface IPayrollService {
  getPeriods(): Promise<PayrollPeriodModel[]>;
  createPeriod(request: CreatePayrollPeriodRequest): Promise<string>;
  getRuns(periodId?: string): Promise<PayrollRunModel[]>;
  getRunById(id: string): Promise<PayrollRunDetailModel>;
  generateDraftRun(request: GenerateDraftPayrollRunRequest): Promise<string>;
  recalculateRun(id: string, request: RecalculateDraftPayrollRunRequest): Promise<string>;
  finalizeRun(id: string, request: FinalizePayrollRunRequest): Promise<PayrollRunDetailModel>;
  recordPaymentReference(
    id: string,
    request: RecordPayrollPaymentReferenceRequest,
  ): Promise<PayrollRunDetailModel>;
  getEmployeeBreakdown(
    runId: string,
    employeeResultId: string,
  ): Promise<PayrollEmployeeDetailModel>;
  getPayslip(runId: string, employeeResultId: string): Promise<EmployeePayslipModel>;
}
