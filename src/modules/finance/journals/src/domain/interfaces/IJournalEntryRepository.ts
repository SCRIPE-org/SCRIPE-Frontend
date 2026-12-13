import type {
  JournalEntryDetail,
  JournalEntryFilters,
  JournalEntryInput,
  JournalEntryPage,
} from "../entities/JournalEntry";

/** Repository contract for legal-entity scoped double-entry journal entries. */
export interface IJournalEntryRepository {
  listLegalEntities(
    page: number,
    search?: string,
  ): Promise<{ items: { id: string; name: string }[]; totalCount: number }>;
  list(
    legalEntityId: string,
    page: number,
    pageSize: number,
    search?: string,
    filters?: JournalEntryFilters,
  ): Promise<JournalEntryPage>;
  get(id: string): Promise<JournalEntryDetail>;
  create(input: JournalEntryInput): Promise<string>;
  update(id: string, input: JournalEntryInput): Promise<void>;
  remove(id: string): Promise<void>;
}
