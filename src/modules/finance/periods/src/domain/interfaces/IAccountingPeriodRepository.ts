import type {
  AccountingPeriod,
  AccountingPeriodFilters,
  AccountingPeriodInput,
  AccountingPeriodPage,
} from "../entities/AccountingPeriod";

/** Repository contract for legal-entity scoped fiscal accounting periods. */
export interface IAccountingPeriodRepository {
  listLegalEntities(
    page: number,
    search?: string,
  ): Promise<{ items: { id: string; name: string }[]; totalCount: number }>;
  list(
    legalEntityId: string,
    page: number,
    pageSize: number,
    search?: string,
    filters?: AccountingPeriodFilters,
  ): Promise<AccountingPeriodPage>;
  get(id: string): Promise<AccountingPeriod>;
  create(input: AccountingPeriodInput): Promise<string>;
  update(id: string, input: AccountingPeriodInput): Promise<void>;
  close(id: string, rowVersion?: number): Promise<void>;
  reopen(id: string, rowVersion?: number): Promise<void>;
  lock(id: string, rowVersion?: number): Promise<void>;
}
