import type { TrialBalanceQueryParams, TrialBalanceReport } from "../entities/TrialBalance";

/** Repository contract for six-column reconciled trial balance queries. */
export interface ITrialBalanceRepository {
  getTrialBalance(params: TrialBalanceQueryParams): Promise<TrialBalanceReport>;
}
