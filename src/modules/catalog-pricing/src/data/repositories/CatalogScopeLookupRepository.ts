import type {
  CatalogContactLookupOption,
  CatalogScopeOption,
} from "../../domain/entities/CatalogPricing";
import type {
  ICatalogScopeLookupRepository,
  ICatalogScopeLookupService,
} from "../../domain/interfaces/ICatalogScopeLookupService";

/** Repository for read-only OrganizationCore & Contacts selectors in CatalogPricing. */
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

  searchContacts(query: string): Promise<CatalogContactLookupOption[]> {
    return this.service.searchContacts(query);
  }
}
