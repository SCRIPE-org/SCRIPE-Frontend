import {
  HrmsOverviewDto,
  WorkforceCensusItemDto,
  ExpiringContractItemDto,
  PagedResultDto,
} from "../../data/models/HrmsOverviewModels";

export interface IHrmsOverviewService {
  getOverview(asOfDate?: string, branchId?: string): Promise<HrmsOverviewDto>;

  getWorkforceCensus(
    page?: number,
    pageSize?: number,
    search?: string,
    branchId?: string,
    departmentId?: string,
    status?: string,
  ): Promise<PagedResultDto<WorkforceCensusItemDto>>;

  getExpiringContracts(
    page?: number,
    pageSize?: number,
    daysAhead?: number,
    branchId?: string,
  ): Promise<PagedResultDto<ExpiringContractItemDto>>;
}
