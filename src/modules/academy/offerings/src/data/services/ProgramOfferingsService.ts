import type { IApiService } from "@core/interfaces/api.interface";
import type { IProgramOfferingsService } from "../../domain/interfaces/IProgramOfferingsService";
import type {
  ProgramOffering,
  CreateOfferingPayload,
  BranchSummary,
} from "../../domain/entities/ProgramOffering";
import type {
  ProgramOfferingModel,
  RawBranchItemModel,
} from "../models/ProgramOfferingModel";
import { ProgramOfferingMapper } from "../mappers/ProgramOfferingMapper";
import { PROGRAM_OFFERINGS_ENDPOINTS } from "./program-offerings.endpoints";

export class ProgramOfferingsService implements IProgramOfferingsService {
  constructor(
    private readonly api: IApiService,
    private readonly orgApi?: IApiService
  ) {}

  async getOfferings(
    branchId?: string,
    seasonId?: string,
    programId?: string
  ): Promise<ProgramOffering[]> {
    const url = PROGRAM_OFFERINGS_ENDPOINTS.LIST(branchId, seasonId, programId);
    return await this.api.get<ProgramOfferingModel[]>(url);
  }

  async createOffering(payload: CreateOfferingPayload): Promise<ProgramOffering> {
    const url = PROGRAM_OFFERINGS_ENDPOINTS.CREATE();
    return await this.api.post<ProgramOfferingModel>(url, payload);
  }

  async getBranches(): Promise<BranchSummary[]> {
    if (!this.orgApi) {
      throw new Error("Organization branch API client is not configured.");
    }
    const res = await this.orgApi.get<
      { items?: RawBranchItemModel[] } | RawBranchItemModel[]
    >(PROGRAM_OFFERINGS_ENDPOINTS.BRANCHES());
    const items = Array.isArray(res) ? res : (res?.items ?? []);
    return items
      .map(ProgramOfferingMapper.toBranchSummary)
      .filter((branch): branch is BranchSummary => branch !== null);
  }
}
