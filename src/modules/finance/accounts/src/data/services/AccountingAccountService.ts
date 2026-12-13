import type { IApiService } from "@core/interfaces/api.interface";
import { V1 } from "@/core/config/api-endpoints/_shared";
import type { AccountingAccountFilters, AccountingAccountInput } from "../../domain/entities/AccountingAccount";
import type { AccountingAccountDto, AccountingAccountPageDto } from "../models/AccountingAccountDto";

const accountsEndpoint = `${V1}/finance/accounts`;

/** HTTP transport for tenant-scoped chart of accounts. */
export class AccountingAccountService {
  constructor(private readonly api: IApiService, private readonly organizationApi: IApiService) {}

  listLegalEntities(page: number, search?: string): Promise<{ items: { id: string; name: string }[]; totalCount: number }> {
    return this.organizationApi.get(`${V1}/legal-entities`, { page, pageSize: 50, search });
  }

  list(legalEntityId: string, page: number, pageSize: number, search?: string, filters?: AccountingAccountFilters): Promise<AccountingAccountPageDto> {
    return this.api.get(accountsEndpoint, { legalEntityId, page, pageSize, search, ...filters });
  }

  get(id: string): Promise<AccountingAccountDto> {
    return this.api.get(`${accountsEndpoint}/${encodeURIComponent(id)}`);
  }

  create(input: AccountingAccountInput): Promise<string> {
    return this.api.post(accountsEndpoint, input);
  }

  update(id: string, input: AccountingAccountInput): Promise<void> {
    return this.api.put(`${accountsEndpoint}/${encodeURIComponent(id)}`, input);
  }
}
