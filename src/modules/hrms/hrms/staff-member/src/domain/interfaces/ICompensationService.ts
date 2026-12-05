import {
  CompensationRecordDto,
  StaffCompensationSummaryDto,
  RegisterCompensationRequestDto,
  UpdateCompensationRequestDto,
} from "../../data/models/CompensationModels";

export interface ICompensationService {
  getStaffCompensation(
    staffMemberId: string,
    asOfDate?: string,
  ): Promise<StaffCompensationSummaryDto>;
  getHistory(staffMemberId: string): Promise<CompensationRecordDto[]>;
  registerRate(data: RegisterCompensationRequestDto): Promise<CompensationRecordDto>;
  updateRate(id: string, data: UpdateCompensationRequestDto): Promise<CompensationRecordDto>;
}
