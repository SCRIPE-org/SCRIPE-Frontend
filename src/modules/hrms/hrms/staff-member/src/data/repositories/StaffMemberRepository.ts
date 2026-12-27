/**
 * StaffMember Repository Implementation
 *
 * Implements IStaffMemberRepository using the StaffMemberService.
 * Uses StaffMemberMapper to convert between Models (DTOs) and Entities.
 *
 * Clean Architecture Pattern:
 * - Service handles API calls, returns Models
 * - Repository uses Mapper to convert to Entities
 * - ViewModel uses Repository, works with Entities
 */
import type {
  IStaffMemberRepository,
  StaffMemberListParams,
} from "../../domain/interfaces/IStaffMemberRepository";
import type {
  IStaffMemberService,
  IdentityAccountSearchResult,
  OptionItem,
} from "../../domain/interfaces/IStaffMemberService";
import type { StaffMember } from "../../domain/entities/StaffMember";
import { EmploymentLifecycleChange } from "../../domain/entities/EmploymentLifecycleChange";
import type {
  TransferEmployeeRequestJson,
  ChangeEmployeeJobRequestJson,
  ChangeEmployeeManagerRequestJson,
  EvaluateProbationRequestJson,
  TerminateEmploymentRequestJson,
} from "../models/EmploymentLifecycleModel";
import { StaffMemberMapper } from "../mappers/StaffMemberMapper";

/**
 * Documentation for module export
 */
export class StaffMemberRepository implements IStaffMemberRepository {
  constructor(private readonly service: IStaffMemberService) {}

  async getAll(params: StaffMemberListParams) {
    const result = await this.service.getAll(params);

    return {
      items: result.items.map((model) => StaffMemberMapper.toEntity(model)),
      totalCount: result.totalCount,
      page: result.page,
      pageSize: result.pageSize,
      totalPages: result.totalPages,
      hasNextPage: result.hasNextPage,
      hasPreviousPage: result.hasPreviousPage,
    };
  }

  async getById(id: string): Promise<StaffMember> {
    const model = await this.service.getById(id);
    return StaffMemberMapper.toEntity(model);
  }

  async create(data: Record<string, unknown>): Promise<string> {
    const response = await this.service.create(data);
    return response.id;
  }

  async update(id: string, data: Record<string, unknown>): Promise<void> {
    await this.service.update(id, data);
  }

  async delete(id: string): Promise<void> {
    await this.service.delete(id);
  }

  async transfer(id: string, data: TransferEmployeeRequestJson): Promise<void> {
    await this.service.transfer(id, data);
  }

  async changeJob(id: string, data: ChangeEmployeeJobRequestJson): Promise<void> {
    await this.service.changeJob(id, data);
  }

  async changeManager(id: string, data: ChangeEmployeeManagerRequestJson): Promise<void> {
    await this.service.changeManager(id, data);
  }

  async evaluateProbation(id: string, data: EvaluateProbationRequestJson): Promise<void> {
    await this.service.evaluateProbation(id, data);
  }

  async terminate(id: string, data: TerminateEmploymentRequestJson): Promise<void> {
    await this.service.terminate(id, data);
  }

  async getHistory(id: string): Promise<EmploymentLifecycleChange[]> {
    const list = await this.service.getHistory(id);
    return (list ?? []).map((json) => new EmploymentLifecycleChange(json));
  }

  async searchIdentityAccounts(query: string): Promise<IdentityAccountSearchResult[]> {
    return this.service.searchIdentityAccounts(query);
  }

  async getBranchOptions(): Promise<OptionItem[]> {
    return this.service.getBranches();
  }

  async getDepartmentOptions(branchId?: string, activeOnly: boolean = true): Promise<OptionItem[]> {
    return this.service.getDepartments(branchId, activeOnly);
  }

  async getJobDefinitionOptions(): Promise<OptionItem[]> {
    return this.service.getJobDefinitions();
  }

  async getJobGradeOptions(): Promise<OptionItem[]> {
    return this.service.getJobGrades();
  }

  async getManagerOptions(query?: string): Promise<OptionItem[]> {
    return this.service.getManagers(query);
  }
}
