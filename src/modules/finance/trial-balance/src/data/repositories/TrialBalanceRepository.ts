import type { TrialBalanceQueryParams, TrialBalanceReport } from "../../domain/entities/TrialBalance";
import type { ITrialBalanceRepository } from "../../domain/interfaces/ITrialBalanceRepository";
import { TrialBalanceService } from "../services/TrialBalanceService";

/** Repository adapter isolating Finance HTTP trial balance endpoints from presentation. */
export class TrialBalanceRepository implements ITrialBalanceRepository {
  constructor(private readonly service: TrialBalanceService) {}

  getTrialBalance(params: TrialBalanceQueryParams): Promise<TrialBalanceReport> {
    return this.service.getTrialBalance(params);
  }
}
