import type {
  JournalEntryDetail,
  JournalEntryFilters,
  JournalEntryInput,
  JournalEntryLifecyclePayload,
  JournalEntryPage,
  OrganizationDimensionOption,
  ReverseJournalEntryInput,
} from "../../domain/entities/JournalEntry";
import type { IJournalEntryRepository } from "../../domain/interfaces/IJournalEntryRepository";
import { JournalEntryService } from "../services/JournalEntryService";

/** Repository adapter isolating Finance HTTP journal contracts from presentation. */
export class JournalEntryRepository implements IJournalEntryRepository {
  constructor(private readonly service: JournalEntryService) {}

  listLegalEntities(page: number, search?: string) {
    return this.service.listLegalEntities(page, search);
  }

  listBranches(
    page = 1,
    search?: string,
  ): Promise<{ items: OrganizationDimensionOption[]; totalCount?: number }> {
    return this.service.listBranches(page, search);
  }

  listDepartments(
    page = 1,
    branchId?: string,
    search?: string,
  ): Promise<{ items: OrganizationDimensionOption[]; totalCount?: number }> {
    return this.service.listDepartments(page, branchId, search);
  }

  list(
    legalEntityId: string,
    page: number,
    pageSize: number,
    search?: string,
    filters?: JournalEntryFilters,
  ): Promise<JournalEntryPage> {
    return this.service.list(legalEntityId, page, pageSize, search, filters);
  }

  get(id: string): Promise<JournalEntryDetail> {
    return this.service.get(id);
  }

  create(input: JournalEntryInput): Promise<string> {
    return this.service.create(input);
  }

  update(id: string, input: JournalEntryInput): Promise<void> {
    return this.service.update(id, input);
  }

  approve(id: string, payload?: JournalEntryLifecyclePayload): Promise<void> {
    return this.service.approve(id, payload);
  }

  post(id: string, payload?: JournalEntryLifecyclePayload): Promise<void> {
    return this.service.post(id, payload);
  }

  reverse(id: string, input: ReverseJournalEntryInput): Promise<{ id: string }> {
    return this.service.reverse(id, input);
  }

  remove(id: string): Promise<void> {
    return this.service.remove(id);
  }
}
