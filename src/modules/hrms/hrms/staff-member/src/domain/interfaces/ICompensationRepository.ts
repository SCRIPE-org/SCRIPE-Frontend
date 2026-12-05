import { CompensationRecord, StaffCompensationSummary } from "../entities/CompensationRecord";
import {
  RegisterCompensationRequestDto,
  UpdateCompensationRequestDto,
} from "../../data/models/CompensationModels";

export interface ICompensationRepository {
  getStaffCompensation(staffMemberId: string, asOfDate?: string): Promise<StaffCompensationSummary>;
  getHistory(staffMemberId: string): Promise<CompensationRecord[]>;
  registerRate(data: RegisterCompensationRequestDto): Promise<CompensationRecord>;
  updateRate(id: string, data: UpdateCompensationRequestDto): Promise<CompensationRecord>;
}
