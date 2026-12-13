import type { IApiService } from "@core/interfaces/api.interface";
import { V1 } from "@/core/config/api-endpoints/_shared";
import type {
  AccountingPeriodFilters,
  AccountingPeriodInput,
} from "../../domain/entities/AccountingPeriod";
import type {
  AccountingPeriodDto,
  AccountingPeriodPageDto,
} from "../models/AccountingPeriodDto";

const periodsEndpoint = `${V1}/finance/periods`;

/** HTTP transport for tenant-scoped accounting periods. */
export class AccountingPeriodService {
  constructor(
    private readonly api: IApiService,
    private readonly organizationApi: IApiService,
  ) {}

  listLegalEntities(
    page: number,
    search?: string,
  ): Promise<{ items: { id: string; name: string }[]; totalCount: number }> {
    return this.organizationApi.get(`${V1}/legal-entities`, { page, pageSize: 50, search });
  }

  list(
    legalEntityId: string,
    page: number,
    pageSize: number,
    search?: string,
    filters?: AccountingPeriodFilters,
  ): Promise<AccountingPeriodPageDto> {
    return this.api.get(periodsEndpoint, {
      legalEntityId,
      page,
      pageSize,
      search,
      ...filters,
    });
  }

  get(id: string): Promise<AccountingPeriodDto> {
    return this.api.get(`${periodsEndpoint}/${encodeURIComponent(id)}`);
  }

  create(input: AccountingPeriodInput): Promise<string> {
    return this.api.post(periodsEndpoint, input);
  }

  update(id: string, input: AccountingPeriodInput): Promise<void> {
    return this.api.put(`${periodsEndpoint}/${encodeURIComponent(id)}`, input);
  }

  close(id: string, rowVersion?: number): Promise<void> {
    return this.api.post(`${periodsEndpoint}/${encodeURIComponent(id)}/close`, { rowVersion });
  }

  reopen(id: string, rowVersion?: number): Promise<void> {
    return this.api.post(`${periodsEndpoint}/${encodeURIComponent(id)}/reopen`, { rowVersion });
  }

  lock(id: string, rowVersion?: number): Promise<void> {
    return this.api.post(`${periodsEndpoint}/${encodeURIComponent(id)}/lock`, { rowVersion });
  }
}
