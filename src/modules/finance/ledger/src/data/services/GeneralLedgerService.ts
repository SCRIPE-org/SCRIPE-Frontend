import type { IApiService } from "@core/interfaces/api.interface";
import { V1 } from "@/core/config/api-endpoints/_shared";
import type { GeneralLedgerQueryParams } from "../../domain/entities/GeneralLedger";
import type { GeneralLedgerReportDto, LedgerJournalEntryDetailDto } from "../models/GeneralLedgerDto";

const ledgerEndpoint = `${V1}/finance/ledger`;

/** HTTP transport for general ledger balances, movements, and entry drill-downs. */
export class GeneralLedgerService {
  constructor(private readonly api: IApiService) {}

  getLedger(params: GeneralLedgerQueryParams): Promise<GeneralLedgerReportDto> {
    return this.api.get(ledgerEndpoint, {
      legalEntityId: params.legalEntityId,
      accountingAccountId: params.accountingAccountId,
      accountingPeriodId: params.accountingPeriodId || undefined,
      fromDate: params.fromDate || undefined,
      toDate: params.toDate || undefined,
      branchId: params.branchId || undefined,
      departmentId: params.departmentId || undefined,
      search: params.search || undefined,
      page: params.page ?? 1,
      pageSize: params.pageSize ?? 50,
    });
  }

  getPostedEntryDetail(legalEntityId: string, journalEntryId: string): Promise<LedgerJournalEntryDetailDto> {
    return this.api.get(`${ledgerEndpoint}/entries/${encodeURIComponent(journalEntryId)}`, {
      legalEntityId,
    });
  }
}
