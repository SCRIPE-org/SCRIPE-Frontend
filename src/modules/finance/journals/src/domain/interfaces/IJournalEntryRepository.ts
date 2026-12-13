import type {
  JournalEntryDetail,
  JournalEntryFilters,
  JournalEntryInput,
  JournalEntryLifecyclePayload,
  JournalEntryPage,
  OrganizationDimensionOption,
  ReverseJournalEntryInput,
} from "../entities/JournalEntry";

/** Repository contract for legal-entity scoped double-entry journal entries. */
export interface IJournalEntryRepository {
  listLegalEntities(
    page: number,
    search?: string,
  ): Promise<{ items: { id: string; name: string }[]; totalCount: number }>;
  listBranches(
    page?: number,
    search?: string,
  ): Promise<{ items: OrganizationDimensionOption[]; totalCount?: number }>;
  listDepartments(
    page?: number,
    branchId?: string,
    search?: string,
  ): Promise<{ items: OrganizationDimensionOption[]; totalCount?: number }>;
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
  approve(id: string, payload?: JournalEntryLifecyclePayload): Promise<void>;
  post(id: string, payload?: JournalEntryLifecyclePayload): Promise<void>;
  reverse(id: string, input: ReverseJournalEntryInput): Promise<{ id: string }>;
  remove(id: string): Promise<void>;
}
