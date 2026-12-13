import type { AccountingAccountFilters, AccountingAccountInput, AccountingAccountPage } from "../../domain/entities/AccountingAccount";
import type { IAccountingAccountRepository } from "../../domain/interfaces/IAccountingAccountRepository";
import type { AccountingAccountService } from "../services/AccountingAccountService";

export class AccountingAccountRepository implements IAccountingAccountRepository {
  constructor(private readonly service: AccountingAccountService) {}

  listLegalEntities(page: number, search?: string) {
    return this.service.listLegalEntities(page, search);
  }

  async list(legalEntityId: string, page: number, pageSize: number, search?: string, filters?: AccountingAccountFilters): Promise<AccountingAccountPage> {
    const result = await this.service.list(legalEntityId, page, pageSize, search, filters);
    return { items: result.items.map((item) => ({ ...item })), totalCount: result.totalCount, page: result.pageNumber, pageSize: result.pageSize };
  }

  async get(id: string) {
    return { ...(await this.service.get(id)) };
  }

  create(input: AccountingAccountInput) {
    return this.service.create(input);
  }

  update(id: string, input: AccountingAccountInput) {
    return this.service.update(id, input);
  }
}
