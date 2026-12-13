import type {
  GeneralLedgerQueryParams,
  GeneralLedgerReport,
  LedgerJournalEntryDetail,
} from "../../domain/entities/GeneralLedger";
import type { IGeneralLedgerRepository } from "../../domain/interfaces/IGeneralLedgerRepository";
import { GeneralLedgerService } from "../services/GeneralLedgerService";

/** Repository adapter isolating Finance HTTP general ledger endpoints from presentation. */
export class GeneralLedgerRepository implements IGeneralLedgerRepository {
  constructor(private readonly service: GeneralLedgerService) {}

  getLedger(params: GeneralLedgerQueryParams): Promise<GeneralLedgerReport> {
    return this.service.getLedger(params);
  }

  getPostedEntryDetail(legalEntityId: string, journalEntryId: string): Promise<LedgerJournalEntryDetail> {
    return this.service.getPostedEntryDetail(legalEntityId, journalEntryId);
  }
}
