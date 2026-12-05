import type { IApiService } from "@/core/interfaces/api.interface";
import { IHrmsOverviewService } from "../../domain/interfaces/IHrmsOverviewService";
import {
  HrmsOverviewDto,
  WorkforceCensusItemDto,
  ExpiringContractItemDto,
  PagedResultDto,
} from "../models/HrmsOverviewModels";
import { HRMS_OVERVIEW_ENDPOINTS } from "./hrms-overview.endpoints";

export class HrmsOverviewService implements IHrmsOverviewService {
  constructor(private readonly api: IApiService) {}

  async getOverview(asOfDate?: string, branchId?: string): Promise<HrmsOverviewDto> {
    return this.api.get<HrmsOverviewDto>(HRMS_OVERVIEW_ENDPOINTS.OVERVIEW(asOfDate, branchId));
  }

  async getWorkforceCensus(
    page = 1,
    pageSize = 20,
    search?: string,
    branchId?: string,
    departmentId?: string,
    status?: string,
  ): Promise<PagedResultDto<WorkforceCensusItemDto>> {
    return this.api.get<PagedResultDto<WorkforceCensusItemDto>>(
      HRMS_OVERVIEW_ENDPOINTS.WORKFORCE_CENSUS(
        page,
        pageSize,
        search,
        branchId,
        departmentId,
        status,
      ),
    );
  }

  async getExpiringContracts(
    page = 1,
    pageSize = 20,
    daysAhead = 60,
    branchId?: string,
  ): Promise<PagedResultDto<ExpiringContractItemDto>> {
    return this.api.get<PagedResultDto<ExpiringContractItemDto>>(
      HRMS_OVERVIEW_ENDPOINTS.EXPIRING_CONTRACTS(page, pageSize, daysAhead, branchId),
    );
  }
}
