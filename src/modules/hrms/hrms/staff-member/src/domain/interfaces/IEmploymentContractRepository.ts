import { EmploymentContract } from "../entities/EmploymentContract";
import {
  CreateEmploymentContractRequestDto,
  RenewEmploymentContractRequestDto,
  UpdateEmploymentContractDraftRequestDto,
  TerminateEmploymentContractRequestDto,
} from "../../data/models/EmploymentContractModel";

export interface IEmploymentContractRepository {
  getByStaffMemberId(staffMemberId: string): Promise<EmploymentContract[]>;
  getById(id: string): Promise<EmploymentContract>;
  getExpiring(withinDays?: number): Promise<EmploymentContract[]>;
  create(data: CreateEmploymentContractRequestDto): Promise<EmploymentContract>;
  renew(data: RenewEmploymentContractRequestDto): Promise<EmploymentContract>;
  update(id: string, data: UpdateEmploymentContractDraftRequestDto): Promise<EmploymentContract>;
  terminate(id: string, data: TerminateEmploymentContractRequestDto): Promise<void>;
}
