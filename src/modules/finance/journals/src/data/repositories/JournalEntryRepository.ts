import type {
  JournalEntryDetail,
  JournalEntryFilters,
  JournalEntryInput,
  JournalEntryPage,
} from "../../domain/entities/JournalEntry";
import type { IJournalEntryRepository } from "../../domain/interfaces/IJournalEntryRepository";
import { JournalEntryService } from "../services/JournalEntryService";

/** Repository adapter isolating Finance HTTP journal contracts from presentation. */
export class JournalEntryRepository implements IJournalEntryRepository {
  constructor(private readonly service: JournalEntryService) {}

  listLegalEntities(page: number, search?: string) {
    return this.service.listLegalEntities(page, search);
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

  remove(id: string): Promise<void> {
    return this.service.remove(id);
  }
}
