import type { IPersonalRecordRepository } from "../../domain/interfaces/IPersonalRecordRepository";
import type { IPersonalRecordService } from "../../domain/interfaces/IPersonalRecordService";
import type { StaffPersonalRecord } from "../../domain/entities/StaffPersonalRecord";
import type { UpsertPersonalRecordModel } from "../models/PersonalRecordModel";
import { PersonalRecordMapper } from "../mappers/PersonalRecordMapper";

export class PersonalRecordRepository implements IPersonalRecordRepository {
  constructor(private readonly service: IPersonalRecordService) {}

  async getByStaffMemberId(staffMemberId: string): Promise<StaffPersonalRecord | null> {
    const dto = await this.service.getByStaffMemberId(staffMemberId);
    return dto ? PersonalRecordMapper.toDomain(dto) : null;
  }

  async upsert(
    staffMemberId: string,
    data: UpsertPersonalRecordModel,
  ): Promise<StaffPersonalRecord> {
    const dto = await this.service.upsert(staffMemberId, data);
    return PersonalRecordMapper.toDomain(dto);
  }
}
