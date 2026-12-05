import type {
  CreatePayrollPeriodRequest,
  GenerateDraftPayrollRunRequest,
  RecalculateDraftPayrollRunRequest,
  FinalizePayrollRunRequest,
  RecordPayrollPaymentReferenceRequest,
} from "../../data/models/PayrollModels";
import type {
  PayrollPeriod,
  PayrollRun,
  PayrollEmployeeDetail,
  EmployeePayslip,
} from "../entities/PayrollEntities";

export interface IPayrollRepository {
  getPeriods(): Promise<PayrollPeriod[]>;
  createPeriod(request: CreatePayrollPeriodRequest): Promise<string>;
  getRuns(periodId?: string): Promise<PayrollRun[]>;
  getRunById(id: string): Promise<PayrollRun>;
  generateDraftRun(request: GenerateDraftPayrollRunRequest): Promise<string>;
  recalculateRun(id: string, request: RecalculateDraftPayrollRunRequest): Promise<string>;
  finalizeRun(id: string, request: FinalizePayrollRunRequest): Promise<PayrollRun>;
  recordPaymentReference(
    id: string,
    request: RecordPayrollPaymentReferenceRequest,
  ): Promise<PayrollRun>;
  getEmployeeBreakdown(runId: string, employeeResultId: string): Promise<PayrollEmployeeDetail>;
  getPayslip(runId: string, employeeResultId: string): Promise<EmployeePayslip>;
}
