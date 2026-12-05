import type { IApiService } from "@core/interfaces/api.interface";
import type { IPersonalRecordService } from "../../domain/interfaces/IPersonalRecordService";
import type {
  PersonalRecordResponseDto,
  UpsertPersonalRecordModel,
} from "../models/PersonalRecordModel";
import { PERSONAL_RECORD_ENDPOINTS } from "./personal-record.endpoints";

export class PersonalRecordService implements IPersonalRecordService {
  constructor(private readonly api: IApiService) {}

  async getByStaffMemberId(staffMemberId: string): Promise<PersonalRecordResponseDto | null> {
    return this.api.get<PersonalRecordResponseDto | null>(
      PERSONAL_RECORD_ENDPOINTS.BY_STAFF_ID(staffMemberId),
    );
  }

  async upsert(
    staffMemberId: string,
    data: UpsertPersonalRecordModel,
  ): Promise<PersonalRecordResponseDto> {
    return this.api.put<PersonalRecordResponseDto>(
      PERSONAL_RECORD_ENDPOINTS.UPSERT(staffMemberId),
      data,
    );
  }
}
