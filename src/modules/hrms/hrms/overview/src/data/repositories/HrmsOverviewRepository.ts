import { IHrmsOverviewRepository } from "../../domain/interfaces/IHrmsOverviewRepository";
import { IHrmsOverviewService } from "../../domain/interfaces/IHrmsOverviewService";
import {
  HrmsOverview,
  WorkforceCensusItem,
  ExpiringContractItem,
} from "../../domain/entities/HrmsOverview";
import { PagedResultDto } from "../../data/models/HrmsOverviewModels";

export class HrmsOverviewRepository implements IHrmsOverviewRepository {
  constructor(private readonly service: IHrmsOverviewService) {}

  async getOverview(asOfDate?: string, branchId?: string): Promise<HrmsOverview> {
    const dto = await this.service.getOverview(asOfDate, branchId);
    return new HrmsOverview(dto);
  }

  async getWorkforceCensus(
    page = 1,
    pageSize = 20,
    search?: string,
    branchId?: string,
    departmentId?: string,
    status?: string,
  ): Promise<PagedResultDto<WorkforceCensusItem>> {
    const result = await this.service.getWorkforceCensus(
      page,
      pageSize,
      search,
      branchId,
      departmentId,
      status,
    );
    return {
      items: (result.items || []).map((i) => new WorkforceCensusItem(i)),
      totalCount: result.totalCount,
      page: result.page,
      pageSize: result.pageSize,
    };
  }

  async getExpiringContracts(
    page = 1,
    pageSize = 20,
    daysAhead = 60,
    branchId?: string,
  ): Promise<PagedResultDto<ExpiringContractItem>> {
    const result = await this.service.getExpiringContracts(page, pageSize, daysAhead, branchId);
    return {
      items: (result.items || []).map((i) => new ExpiringContractItem(i)),
      totalCount: result.totalCount,
      page: result.page,
      pageSize: result.pageSize,
    };
  }
}
