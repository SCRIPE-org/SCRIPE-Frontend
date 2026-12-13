import type {
  GeneralLedgerQueryParams,
  GeneralLedgerReport,
  LedgerJournalEntryDetail,
} from "../entities/GeneralLedger";

/** Repository contract for read-only posted general ledger movements and drill-downs. */
export interface IGeneralLedgerRepository {
  getLedger(params: GeneralLedgerQueryParams): Promise<GeneralLedgerReport>;
  getPostedEntryDetail(legalEntityId: string, journalEntryId: string): Promise<LedgerJournalEntryDetail>;
}
