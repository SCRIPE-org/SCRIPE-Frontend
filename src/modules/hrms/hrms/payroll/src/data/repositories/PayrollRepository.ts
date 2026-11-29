import type {
  CreatePayrollPeriodRequest,
  GenerateDraftPayrollRunRequest,
  RecalculateDraftPayrollRunRequest,
  FinalizePayrollRunRequest,
  RecordPayrollPaymentReferenceRequest,
} from "../models/PayrollModels";
import type {
  PayrollPeriod,
  PayrollRun,
  PayrollEmployeeDetail,
  EmployeePayslip,
} from "../../domain/entities/PayrollEntities";
import type { IPayrollService } from "../../domain/interfaces/IPayrollService";
import type { IPayrollRepository } from "../../domain/interfaces/IPayrollRepository";
import { PayrollMapper } from "../mappers/PayrollMapper";

export class PayrollRepository implements IPayrollRepository {
  constructor(private readonly service: IPayrollService) {}

  async getPeriods(): Promise<PayrollPeriod[]> {
    const models = await this.service.getPeriods();
    return (models || []).map(PayrollMapper.toPeriodEntity);
  }

  async createPeriod(request: CreatePayrollPeriodRequest): Promise<string> {
    return this.service.createPeriod(request);
  }

  async getRuns(periodId?: string): Promise<PayrollRun[]> {
    const models = await this.service.getRuns(periodId);
    return (models || []).map(PayrollMapper.toRunEntity);
  }

  async getRunById(id: string): Promise<PayrollRun> {
    const model = await this.service.getRunById(id);
    return PayrollMapper.toRunEntity(model);
  }

  async generateDraftRun(request: GenerateDraftPayrollRunRequest): Promise<string> {
    return this.service.generateDraftRun(request);
  }

  async recalculateRun(id: string, request: RecalculateDraftPayrollRunRequest): Promise<string> {
    return this.service.recalculateRun(id, request);
  }

  async finalizeRun(id: string, request: FinalizePayrollRunRequest): Promise<PayrollRun> {
    const model = await this.service.finalizeRun(id, request);
    return PayrollMapper.toRunEntity(model);
  }

  async recordPaymentReference(
    id: string,
    request: RecordPayrollPaymentReferenceRequest
  ): Promise<PayrollRun> {
    const model = await this.service.recordPaymentReference(id, request);
    return PayrollMapper.toRunEntity(model);
  }

  async getEmployeeBreakdown(
    runId: string,
    employeeResultId: string
  ): Promise<PayrollEmployeeDetail> {
    const model = await this.service.getEmployeeBreakdown(runId, employeeResultId);
    return PayrollMapper.toEmployeeDetailEntity(model);
  }

  async getPayslip(
    runId: string,
    employeeResultId: string
  ): Promise<EmployeePayslip> {
    const model = await this.service.getPayslip(runId, employeeResultId);
    return PayrollMapper.toPayslipEntity(model);
  }
}
