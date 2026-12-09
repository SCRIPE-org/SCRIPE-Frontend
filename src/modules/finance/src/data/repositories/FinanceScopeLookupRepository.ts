import type { FinancePartyLookupOption, FinanceScopeOption } from "../../domain/entities/Finance";
import type {
  IFinanceScopeLookupRepository,
  IFinanceScopeLookupService,
} from "../../domain/interfaces/IFinanceScopeLookupService";

/**
 * Clean Architecture repository mediating OrganizationCore/PartyKernel lookups for Finance.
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

  searchParties(search?: string): Promise<FinancePartyLookupOption[]> {
    return this.service.searchParties(search);
  }
}
