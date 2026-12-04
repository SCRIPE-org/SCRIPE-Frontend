import type { StaffPersonalRecord } from "../entities/StaffPersonalRecord";
import type { UpsertPersonalRecordModel } from "../../data/models/PersonalRecordModel";

export interface IPersonalRecordRepository {
  getByStaffMemberId(staffMemberId: string): Promise<StaffPersonalRecord | null>;
  upsert(staffMemberId: string, data: UpsertPersonalRecordModel): Promise<StaffPersonalRecord>;
}
