import type { IApiService } from "@/core/interfaces/api.interface";
import { ICompensationService } from "../../domain/interfaces/ICompensationService";
import {
  CompensationRecordDto,
  StaffCompensationSummaryDto,
  RegisterCompensationRequestDto,
  UpdateCompensationRequestDto,
} from "../models/CompensationModels";
import { COMPENSATION_ENDPOINTS } from "./compensation.endpoints";

export class CompensationService implements ICompensationService {
  constructor(private readonly api: IApiService) {}

  async getStaffCompensation(staffMemberId: string, asOfDate?: string): Promise<StaffCompensationSummaryDto> {
    return this.api.get<StaffCompensationSummaryDto>(
      COMPENSATION_ENDPOINTS.STAFF_COMPENSATION(staffMemberId, asOfDate)
    );
  }

  async getHistory(staffMemberId: string): Promise<CompensationRecordDto[]> {
    return this.api.get<CompensationRecordDto[]>(
      COMPENSATION_ENDPOINTS.HISTORY(staffMemberId)
    );
  }

  async registerRate(data: RegisterCompensationRequestDto): Promise<CompensationRecordDto> {
    return this.api.post<CompensationRecordDto>(
      COMPENSATION_ENDPOINTS.REGISTER,
      data
    );
  }

  async updateRate(id: string, data: UpdateCompensationRequestDto): Promise<CompensationRecordDto> {
    return this.api.put<CompensationRecordDto>(
      COMPENSATION_ENDPOINTS.UPDATE(id),
      data
    );
  }
}

