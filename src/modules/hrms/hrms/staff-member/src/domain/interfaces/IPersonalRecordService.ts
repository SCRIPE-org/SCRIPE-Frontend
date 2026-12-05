import type {
  PersonalRecordResponseDto,
  UpsertPersonalRecordModel,
} from "../../data/models/PersonalRecordModel";

export interface IPersonalRecordService {
  getByStaffMemberId(staffMemberId: string): Promise<PersonalRecordResponseDto | null>;
  upsert(
    staffMemberId: string,
    data: UpsertPersonalRecordModel,
  ): Promise<PersonalRecordResponseDto>;
}
