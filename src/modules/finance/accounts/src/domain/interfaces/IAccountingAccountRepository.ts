import type { AccountingAccount, AccountingAccountFilters, AccountingAccountInput, AccountingAccountPage } from "../entities/AccountingAccount";

export interface IAccountingAccountRepository {
  listLegalEntities(page: number, search?: string): Promise<{ items: { id: string; name: string }[]; totalCount: number }>;
  list(legalEntityId: string, page: number, pageSize: number, search?: string, filters?: AccountingAccountFilters): Promise<AccountingAccountPage>;
  get(id: string): Promise<AccountingAccount>;
  create(input: AccountingAccountInput): Promise<string>;
  update(id: string, input: AccountingAccountInput): Promise<void>;
}
