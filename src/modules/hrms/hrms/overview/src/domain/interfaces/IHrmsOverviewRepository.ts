import {
  HrmsOverview,
  WorkforceCensusItem,
  ExpiringContractItem,
} from "../entities/HrmsOverview";
import { PagedResultDto } from "../../data/models/HrmsOverviewModels";

export interface IHrmsOverviewRepository {
  getOverview(asOfDate?: string, branchId?: string): Promise<HrmsOverview>;

  getWorkforceCensus(
    page?: number,
    pageSize?: number,
    search?: string,
    branchId?: string,
    departmentId?: string,
    status?: string
  ): Promise<PagedResultDto<WorkforceCensusItem>>;

  getExpiringContracts(
    page?: number,
    pageSize?: number,
    daysAhead?: number,
    branchId?: string
  ): Promise<PagedResultDto<ExpiringContractItem>>;
}

