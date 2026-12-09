import type { CatalogPartyLookupOption, CatalogScopeOption } from "../entities/CatalogPricing";

/** Read-only cross-module lookup contract for OrganizationCore scopes and PartyKernel customers. */
export interface ICatalogScopeLookupService {
  listBranches(): Promise<CatalogScopeOption[]>;
  listSites(): Promise<CatalogScopeOption[]>;
  listDepartments(branchId?: string): Promise<CatalogScopeOption[]>;
  searchParties(query: string): Promise<CatalogPartyLookupOption[]>;
}

/** Repository contract for read-only OrganizationCore & PartyKernel lookups in CatalogPricing. */
export interface ICatalogScopeLookupRepository {
  listBranches(): Promise<CatalogScopeOption[]>;
  listSites(): Promise<CatalogScopeOption[]>;
  listDepartments(branchId?: string): Promise<CatalogScopeOption[]>;
  searchParties(query: string): Promise<CatalogPartyLookupOption[]>;
}
