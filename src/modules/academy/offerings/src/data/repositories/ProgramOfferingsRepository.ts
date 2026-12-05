import type { IProgramOfferingsRepository } from "../../domain/interfaces/IProgramOfferingsRepository";
import type { IProgramOfferingsService } from "../../domain/interfaces/IProgramOfferingsService";
import type {
  ProgramOffering,
  CreateOfferingPayload,
  BranchSummary,
} from "../../domain/entities/ProgramOffering";
import { ProgramOfferingMapper } from "../mappers/ProgramOfferingMapper";

export class ProgramOfferingsRepository implements IProgramOfferingsRepository {
  constructor(private readonly service: IProgramOfferingsService) {}

  async fetchOfferings(
    branchId?: string,
    seasonId?: string,
    programId?: string,
  ): Promise<ProgramOffering[]> {
    const dtos = await this.service.getOfferings(branchId, seasonId, programId);
    return dtos.map(ProgramOfferingMapper.toEntity);
  }

  async createOffering(payload: CreateOfferingPayload): Promise<ProgramOffering> {
    const created = await this.service.createOffering(
      ProgramOfferingMapper.toCreateRequest(payload),
    );
    return ProgramOfferingMapper.toEntity(created);
  }

  async fetchBranches(): Promise<BranchSummary[]> {
    if (!this.service.getBranches) {
      return [];
    }
    return await this.service.getBranches();
  }
}
