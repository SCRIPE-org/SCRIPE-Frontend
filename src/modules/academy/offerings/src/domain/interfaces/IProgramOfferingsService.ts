import type {
  ProgramOffering,
  CreateOfferingPayload,
  BranchSummary,
} from "../entities/ProgramOffering";

export interface IProgramOfferingsService {
  getOfferings(
    branchId?: string,
    seasonId?: string,
    programId?: string,
  ): Promise<ProgramOffering[]>;
  createOffering(payload: CreateOfferingPayload): Promise<ProgramOffering>;
  getBranches?(): Promise<BranchSummary[]>;
}
