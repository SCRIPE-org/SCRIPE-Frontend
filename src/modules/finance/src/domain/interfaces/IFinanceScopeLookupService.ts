import type { FinancePartyLookupOption, FinanceScopeOption } from "../entities/Finance";

/**
 * HTTP service contract for OrganizationCore scope lookups and PartyKernel payer search.
 */
export interface IFinanceScopeLookupService {
  listBranches(): Promise<FinanceScopeOption[]>;
  listSites(): Promise<FinanceScopeOption[]>;
  listDepartments(branchId?: string): Promise<FinanceScopeOption[]>;
  searchParties(search?: string): Promise<FinancePartyLookupOption[]>;
}

/**
 * Repository contract for OrganizationCore scope lookups and PartyKernel payer search.
 */
export interface IFinanceScopeLookupRepository {
  listBranches(): Promise<FinanceScopeOption[]>;
  listSites(): Promise<FinanceScopeOption[]>;
  listDepartments(branchId?: string): Promise<FinanceScopeOption[]>;
  searchParties(search?: string): Promise<FinancePartyLookupOption[]>;
}
