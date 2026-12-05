import {
  EmploymentContractResponseDto,
  CreateEmploymentContractRequestDto,
  RenewEmploymentContractRequestDto,
  UpdateEmploymentContractDraftRequestDto,
  TerminateEmploymentContractRequestDto,
} from "../../data/models/EmploymentContractModel";

export interface IEmploymentContractService {
  getByStaffMemberId(staffMemberId: string): Promise<EmploymentContractResponseDto[]>;
  getById(id: string): Promise<EmploymentContractResponseDto>;
  getExpiring(withinDays?: number): Promise<EmploymentContractResponseDto[]>;
  create(data: CreateEmploymentContractRequestDto): Promise<EmploymentContractResponseDto>;
  renew(data: RenewEmploymentContractRequestDto): Promise<EmploymentContractResponseDto>;
  update(
    id: string,
    data: UpdateEmploymentContractDraftRequestDto,
  ): Promise<EmploymentContractResponseDto>;
  terminate(id: string, data: TerminateEmploymentContractRequestDto): Promise<void>;
}
