import { EmploymentContract } from "../../domain/entities/EmploymentContract";
import { IEmploymentContractRepository } from "../../domain/interfaces/IEmploymentContractRepository";
import { IEmploymentContractService } from "../../domain/interfaces/IEmploymentContractService";
import { EmploymentContractMapper } from "../mappers/EmploymentContractMapper";
import {
  CreateEmploymentContractRequestDto,
  RenewEmploymentContractRequestDto,
  UpdateEmploymentContractDraftRequestDto,
  TerminateEmploymentContractRequestDto,
} from "../models/EmploymentContractModel";

export class EmploymentContractRepository implements IEmploymentContractRepository {
  constructor(private readonly service: IEmploymentContractService) {}

  async getByStaffMemberId(staffMemberId: string): Promise<EmploymentContract[]> {
    const dtos = await this.service.getByStaffMemberId(staffMemberId);
    return dtos.map(EmploymentContractMapper.toDomain);
  }

  async getById(id: string): Promise<EmploymentContract> {
    const dto = await this.service.getById(id);
    return EmploymentContractMapper.toDomain(dto);
  }

  async getExpiring(withinDays?: number): Promise<EmploymentContract[]> {
    const dtos = await this.service.getExpiring(withinDays);
    return dtos.map(EmploymentContractMapper.toDomain);
  }

  async create(data: CreateEmploymentContractRequestDto): Promise<EmploymentContract> {
    const dto = await this.service.create(data);
    return EmploymentContractMapper.toDomain(dto);
  }

  async renew(data: RenewEmploymentContractRequestDto): Promise<EmploymentContract> {
    const dto = await this.service.renew(data);
    return EmploymentContractMapper.toDomain(dto);
  }

  async update(
    id: string,
    data: UpdateEmploymentContractDraftRequestDto,
  ): Promise<EmploymentContract> {
    const dto = await this.service.update(id, data);
    return EmploymentContractMapper.toDomain(dto);
  }

  async terminate(id: string, data: TerminateEmploymentContractRequestDto): Promise<void> {
    return this.service.terminate(id, data);
  }
}
