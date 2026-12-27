import type { CatalogContactLookupOption, CatalogScopeOption } from "../entities/CatalogPricing";

/** Read-only cross-module lookup contract for OrganizationCore scopes and Contacts customers. */
export interface ICatalogScopeLookupService {
  listBranches(): Promise<CatalogScopeOption[]>;
  listSites(): Promise<CatalogScopeOption[]>;
  listDepartments(branchId?: string): Promise<CatalogScopeOption[]>;
  searchContacts(query: string): Promise<CatalogContactLookupOption[]>;
}

/** Repository contract for read-only OrganizationCore & Contacts lookups in CatalogPricing. */
export interface ICatalogScopeLookupRepository {
  listBranches(): Promise<CatalogScopeOption[]>;
  listSites(): Promise<CatalogScopeOption[]>;
  listDepartments(branchId?: string): Promise<CatalogScopeOption[]>;
  searchContacts(query: string): Promise<CatalogContactLookupOption[]>;
}
