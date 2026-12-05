import {
  CompensationComponent,
  CompensationComponentsSummary,
} from "../entities/CompensationComponent";
import {
  CreateCompensationComponentRequestDto,
  UpdateCompensationComponentRequestDto,
  ReviseCompensationComponentRequestDto,
  CancelCompensationComponentRequestDto,
  CompensationComponentCategory,
} from "../../data/models/CompensationComponentModels";

export interface ICompensationComponentRepository {
  getByStaffMemberId(
    staffMemberId: string,
    category?: CompensationComponentCategory,
    activeOnly?: boolean,
  ): Promise<CompensationComponent[]>;

  getSummary(staffMemberId: string, asOfDate?: string): Promise<CompensationComponentsSummary>;
  getStaffComponentsSummary(
    staffMemberId: string,
    asOfDate?: string,
  ): Promise<CompensationComponentsSummary>;

  create(data: CreateCompensationComponentRequestDto): Promise<CompensationComponent>;

  update(id: string, data: UpdateCompensationComponentRequestDto): Promise<CompensationComponent>;

  revise(id: string, data: ReviseCompensationComponentRequestDto): Promise<CompensationComponent>;

  cancel(id: string, data: CancelCompensationComponentRequestDto): Promise<CompensationComponent>;
}
