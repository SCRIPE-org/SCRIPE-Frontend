import type { OfferingStatus } from "../../domain/entities/ProgramOffering";

/** Wire DTO returned by the Academy Program Offerings API. */
export interface ProgramOfferingModel {
  id: string;
  programId: string;
  branchId: string;
  seasonId: string;
  externalLocationId?: string | null;
  nameEn: string;
  nameAr: string;
  startDate: string;
  endDate: string;
  maxCapacity: number;
  minCapacity: number;
  enrolledCount: number;
  catalogPriceDefinitionId?: string | null;
  status: OfferingStatus;
}

/** Wire request DTO for creating a Program Offering. */
export interface CreateOfferingRequestModel {
  programId: string;
  branchId: string;
  seasonId: string;
  externalLocationId?: string | null;
  nameEn: string;
  nameAr: string;
  startDate: string;
  endDate: string;
  maxCapacity: number;
  minCapacity: number;
  catalogPriceDefinitionId?: string | null;
}

/** Raw branch DTO returned by the Organization Core Branches API. */
export interface RawBranchItemModel {
  id?: string;
  name?: string;
  nameEn?: string;
  nameAr?: string;
}
