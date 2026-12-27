import type { FinanceContactLookupOption, FinanceScopeOption } from "../entities/Finance";

/**
 * HTTP service contract for OrganizationCore scope lookups and Contacts payer search.
 */
export interface IFinanceScopeLookupService {
  listBranches(): Promise<FinanceScopeOption[]>;
  listSites(): Promise<FinanceScopeOption[]>;
  listDepartments(branchId?: string): Promise<FinanceScopeOption[]>;
  searchContacts(search?: string): Promise<FinanceContactLookupOption[]>;
}

/**
 * Repository contract for OrganizationCore scope lookups and Contacts payer search.
 */
export interface IFinanceScopeLookupRepository {
  listBranches(): Promise<FinanceScopeOption[]>;
  listSites(): Promise<FinanceScopeOption[]>;
  listDepartments(branchId?: string): Promise<FinanceScopeOption[]>;
  searchContacts(search?: string): Promise<FinanceContactLookupOption[]>;
}
