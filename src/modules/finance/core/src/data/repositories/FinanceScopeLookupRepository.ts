import type { FinanceContactLookupOption, FinanceScopeOption } from "../../domain/entities/Finance";
import type {
  IFinanceScopeLookupRepository,
  IFinanceScopeLookupService,
} from "../../domain/interfaces/IFinanceScopeLookupService";

/**
 * Clean Architecture repository mediating OrganizationCore/Contacts lookups for Finance.
 */
export class FinanceScopeLookupRepository implements IFinanceScopeLookupRepository {
  constructor(private readonly service: IFinanceScopeLookupService) {}

  listBranches(): Promise<FinanceScopeOption[]> {
    return this.service.listBranches();
  }

  listSites(): Promise<FinanceScopeOption[]> {
    return this.service.listSites();
  }

  listDepartments(branchId?: string): Promise<FinanceScopeOption[]> {
    return this.service.listDepartments(branchId);
  }

  searchContacts(search?: string): Promise<FinanceContactLookupOption[]> {
    return this.service.searchContacts(search);
  }
}
