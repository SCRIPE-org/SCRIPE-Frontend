import { ICompensationRepository } from "../../domain/interfaces/ICompensationRepository";
import { ICompensationService } from "../../domain/interfaces/ICompensationService";
import {
  CompensationRecord,
  StaffCompensationSummary,
} from "../../domain/entities/CompensationRecord";
import {
  RegisterCompensationRequestDto,
  UpdateCompensationRequestDto,
} from "../models/CompensationModels";

export class CompensationRepository implements ICompensationRepository {
  constructor(private readonly service: ICompensationService) {}

  async getStaffCompensation(
    staffMemberId: string,
    asOfDate?: string,
  ): Promise<StaffCompensationSummary> {
    const dto = await this.service.getStaffCompensation(staffMemberId, asOfDate);
    return new StaffCompensationSummary(dto);
  }

  async getHistory(staffMemberId: string): Promise<CompensationRecord[]> {
    const dtos = await this.service.getHistory(staffMemberId);
    return dtos.map((d) => new CompensationRecord(d));
  }

  async registerRate(data: RegisterCompensationRequestDto): Promise<CompensationRecord> {
    const dto = await this.service.registerRate(data);
    return new CompensationRecord(dto);
  }

  async updateRate(id: string, data: UpdateCompensationRequestDto): Promise<CompensationRecord> {
    const dto = await this.service.updateRate(id, data);
    return new CompensationRecord(dto);
  }
}
