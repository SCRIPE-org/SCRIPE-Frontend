import type { IApiService } from "@core/interfaces/api.interface";
import { V1 } from "@/core/config/api-endpoints/_shared";
import type { TrialBalanceQueryParams } from "../../domain/entities/TrialBalance";
import type { TrialBalanceReportDto } from "../models/TrialBalanceDto";

const trialBalanceEndpoint = `${V1}/finance/trial-balance`;

/** HTTP transport for six-column balanced trial balance schedules. */
export class TrialBalanceService {
  constructor(private readonly api: IApiService) {}

  getTrialBalance(params: TrialBalanceQueryParams): Promise<TrialBalanceReportDto> {
    return this.api.get(trialBalanceEndpoint, {
      legalEntityId: params.legalEntityId,
      fiscalYear: params.fiscalYear ?? undefined,
      accountingPeriodId: params.accountingPeriodId || undefined,
      fromDate: params.fromDate || undefined,
      toDate: params.toDate || undefined,
      branchId: params.branchId || undefined,
      departmentId: params.departmentId || undefined,
      includeZeroBalances: params.includeZeroBalances ?? false,
      includeHierarchy: params.includeHierarchy ?? true,
    });
  }
}
