import type { IApiService } from "@core/interfaces/api.interface";
import { V1 } from "@/core/config/api-endpoints/_shared";
import type {
  JournalEntryFilters,
  JournalEntryInput,
  JournalEntryLifecyclePayload,
  OrganizationDimensionOption,
  ReverseJournalEntryInput,
} from "../../domain/entities/JournalEntry";
import type { JournalEntryDetailDto, JournalEntryPageDto } from "../models/JournalEntryDto";

const journalsEndpoint = `${V1}/finance/journals`;

/** HTTP transport for tenant-scoped double-entry journal entries and lifecycle transitions. */
export class JournalEntryService {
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

  listBranches(
    page = 1,
    search?: string,
  ): Promise<{ items: OrganizationDimensionOption[]; totalCount?: number }> {
    return this.organizationApi.get(`${V1}/branches`, { page, pageSize: 100, search });
  }

  listDepartments(
    page = 1,
    branchId?: string,
    search?: string,
  ): Promise<{ items: OrganizationDimensionOption[]; totalCount?: number }> {
    return this.organizationApi.get(`${V1}/departments`, {
      page,
      pageSize: 100,
      branchId,
      search,
      isActive: true,
    });
  }

  list(
    legalEntityId: string,
    page: number,
    pageSize: number,
    search?: string,
    filters?: JournalEntryFilters,
  ): Promise<JournalEntryPageDto> {
    return this.api.get(journalsEndpoint, {
      legalEntityId,
      page,
      pageSize,
      search,
      ...filters,
    });
  }

  get(id: string): Promise<JournalEntryDetailDto> {
    return this.api.get(`${journalsEndpoint}/${encodeURIComponent(id)}`);
  }

  create(input: JournalEntryInput): Promise<string> {
    return this.api.post(journalsEndpoint, input);
  }

  update(id: string, input: JournalEntryInput): Promise<void> {
    return this.api.put(`${journalsEndpoint}/${encodeURIComponent(id)}`, input);
  }

  approve(id: string, payload?: JournalEntryLifecyclePayload): Promise<void> {
    return this.api.post(`${journalsEndpoint}/${encodeURIComponent(id)}/approve`, payload ?? {});
  }

  post(id: string, payload?: JournalEntryLifecyclePayload): Promise<void> {
    return this.api.post(`${journalsEndpoint}/${encodeURIComponent(id)}/post`, payload ?? {});
  }

  reverse(id: string, input: ReverseJournalEntryInput): Promise<{ id: string }> {
    return this.api.post(`${journalsEndpoint}/${encodeURIComponent(id)}/reverse`, input);
  }

  remove(id: string): Promise<void> {
    return this.api.delete(`${journalsEndpoint}/${encodeURIComponent(id)}`);
  }
}
