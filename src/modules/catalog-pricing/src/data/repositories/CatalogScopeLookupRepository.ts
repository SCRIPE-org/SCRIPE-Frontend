import type {
  CatalogPartyLookupOption,
  CatalogScopeOption,
} from "../../domain/entities/CatalogPricing";
import type {
  ICatalogScopeLookupRepository,
  ICatalogScopeLookupService,
} from "../../domain/interfaces/ICatalogScopeLookupService";

/** Repository for read-only OrganizationCore & PartyKernel selectors in CatalogPricing. */
export class CatalogScopeLookupRepository implements ICatalogScopeLookupRepository {
  constructor(private readonly service: ICatalogScopeLookupService) {}

  listBranches(): Promise<CatalogScopeOption[]> {
    return this.service.listBranches();
  }

  listSites(): Promise<CatalogScopeOption[]> {
    return this.service.listSites();
  }

  listDepartments(branchId?: string): Promise<CatalogScopeOption[]> {
    return this.service.listDepartments(branchId);
  }

  searchParties(query: string): Promise<CatalogPartyLookupOption[]> {
    return this.service.searchParties(query);
  }
}
