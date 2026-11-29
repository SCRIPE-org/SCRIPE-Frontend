import type { IApiService } from "@/core/interfaces/api.interface";
import { IEmploymentContractService } from "../../domain/interfaces/IEmploymentContractService";
import {
  EmploymentContractResponseDto,
  CreateEmploymentContractRequestDto,
  RenewEmploymentContractRequestDto,
  UpdateEmploymentContractDraftRequestDto,
  TerminateEmploymentContractRequestDto,
} from "../models/EmploymentContractModel";
import { EMPLOYMENT_CONTRACT_ENDPOINTS } from "./employment-contract.endpoints";

export class EmploymentContractService implements IEmploymentContractService {
  constructor(private readonly api: IApiService) {}

  async getByStaffMemberId(staffMemberId: string): Promise<EmploymentContractResponseDto[]> {
    return this.api.get<EmploymentContractResponseDto[]>(
      EMPLOYMENT_CONTRACT_ENDPOINTS.STAFF_CONTRACTS(staffMemberId)
    );
  }

  async getById(id: string): Promise<EmploymentContractResponseDto> {
    return this.api.get<EmploymentContractResponseDto>(
      EMPLOYMENT_CONTRACT_ENDPOINTS.BY_ID(id)
    );
  }

  async getExpiring(withinDays?: number): Promise<EmploymentContractResponseDto[]> {
    return this.api.get<EmploymentContractResponseDto[]>(
      EMPLOYMENT_CONTRACT_ENDPOINTS.EXPIRING(withinDays)
    );
  }

  async create(data: CreateEmploymentContractRequestDto): Promise<EmploymentContractResponseDto> {
    return this.api.post<EmploymentContractResponseDto>(
      EMPLOYMENT_CONTRACT_ENDPOINTS.CREATE,
      data
    );
  }

  async renew(data: RenewEmploymentContractRequestDto): Promise<EmploymentContractResponseDto> {
    return this.api.post<EmploymentContractResponseDto>(
      EMPLOYMENT_CONTRACT_ENDPOINTS.RENEW,
      data
    );
  }

  async update(id: string, data: UpdateEmploymentContractDraftRequestDto): Promise<EmploymentContractResponseDto> {
    return this.api.put<EmploymentContractResponseDto>(
      EMPLOYMENT_CONTRACT_ENDPOINTS.UPDATE(id),
      data
    );
  }

  async terminate(id: string, data: TerminateEmploymentContractRequestDto): Promise<void> {
    return this.api.post<void>(
      EMPLOYMENT_CONTRACT_ENDPOINTS.TERMINATE(id),
      data
    );
  }
}
