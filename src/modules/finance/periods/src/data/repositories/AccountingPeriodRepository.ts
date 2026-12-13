import type {
  AccountingPeriod,
  AccountingPeriodFilters,
  AccountingPeriodInput,
  AccountingPeriodPage,
} from "../../domain/entities/AccountingPeriod";
import type { IAccountingPeriodRepository } from "../../domain/interfaces/IAccountingPeriodRepository";
import { AccountingPeriodService } from "../services/AccountingPeriodService";

/** Repository adapter isolating Finance HTTP period contracts from presentation. */
export class AccountingPeriodRepository implements IAccountingPeriodRepository {
  constructor(private readonly service: AccountingPeriodService) {}

  listLegalEntities(page: number, search?: string) {
    return this.service.listLegalEntities(page, search);
  }

  async list(
    legalEntityId: string,
    page: number,
    pageSize: number,
    search?: string,
    filters?: AccountingPeriodFilters,
  ): Promise<AccountingPeriodPage> {
    const result = await this.service.list(legalEntityId, page, pageSize, search, filters);
    return { ...result, items: result.items };
  }

  get(id: string): Promise<AccountingPeriod> {
    return this.service.get(id);
  }

  create(input: AccountingPeriodInput): Promise<string> {
    return this.service.create(input);
  }

  update(id: string, input: AccountingPeriodInput): Promise<void> {
    return this.service.update(id, input);
  }

  close(id: string, rowVersion?: number): Promise<void> {
    return this.service.close(id, rowVersion);
  }

  reopen(id: string, rowVersion?: number): Promise<void> {
    return this.service.reopen(id, rowVersion);
  }

  lock(id: string, rowVersion?: number): Promise<void> {
    return this.service.lock(id, rowVersion);
  }
}
