import {
  CompensationComponentDto,
  CreateCompensationComponentRequestDto,
  UpdateCompensationComponentRequestDto,
  ReviseCompensationComponentRequestDto,
  CancelCompensationComponentRequestDto,
  CompensationComponentsSummaryDto,
  CompensationComponentCategory,
} from "../../data/models/CompensationComponentModels";

export interface ICompensationComponentService {
  getByStaffMemberId(
    staffMemberId: string,
    category?: CompensationComponentCategory,
    activeOnly?: boolean,
  ): Promise<CompensationComponentDto[]>;

  getSummary(staffMemberId: string, asOfDate?: string): Promise<CompensationComponentsSummaryDto>;

  create(data: CreateCompensationComponentRequestDto): Promise<CompensationComponentDto>;

  update(
    id: string,
    data: UpdateCompensationComponentRequestDto,
  ): Promise<CompensationComponentDto>;

  revise(
    id: string,
    data: ReviseCompensationComponentRequestDto,
  ): Promise<CompensationComponentDto>;

  cancel(
    id: string,
    data: CancelCompensationComponentRequestDto,
  ): Promise<CompensationComponentDto>;
}
