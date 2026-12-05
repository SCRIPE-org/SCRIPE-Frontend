import { ICompensationComponentRepository } from "../../domain/interfaces/ICompensationComponentRepository";
import { ICompensationComponentService } from "../../domain/interfaces/ICompensationComponentService";
import {
  CompensationComponent,
  CompensationComponentsSummary,
} from "../../domain/entities/CompensationComponent";
import {
  CreateCompensationComponentRequestDto,
  UpdateCompensationComponentRequestDto,
  ReviseCompensationComponentRequestDto,
  CancelCompensationComponentRequestDto,
  CompensationComponentCategory,
} from "../models/CompensationComponentModels";

export class CompensationComponentRepository implements ICompensationComponentRepository {
  constructor(private readonly service: ICompensationComponentService) {}

  async getByStaffMemberId(
    staffMemberId: string,
    category?: CompensationComponentCategory,
    activeOnly?: boolean,
  ): Promise<CompensationComponent[]> {
    const dtos = await this.service.getByStaffMemberId(staffMemberId, category, activeOnly);
    return dtos.map((d) => new CompensationComponent(d));
  }

  async getSummary(
    staffMemberId: string,
    asOfDate?: string,
  ): Promise<CompensationComponentsSummary> {
    const dto = await this.service.getSummary(staffMemberId, asOfDate);
    return new CompensationComponentsSummary(dto);
  }

  async getStaffComponentsSummary(
    staffMemberId: string,
    asOfDate?: string,
  ): Promise<CompensationComponentsSummary> {
    return this.getSummary(staffMemberId, asOfDate);
  }

  async create(data: CreateCompensationComponentRequestDto): Promise<CompensationComponent> {
    const dto = await this.service.create(data);
    return new CompensationComponent(dto);
  }

  async update(
    id: string,
    data: UpdateCompensationComponentRequestDto,
  ): Promise<CompensationComponent> {
    const dto = await this.service.update(id, data);
    return new CompensationComponent(dto);
  }

  async revise(
    id: string,
    data: ReviseCompensationComponentRequestDto,
  ): Promise<CompensationComponent> {
    const dto = await this.service.revise(id, data);
    return new CompensationComponent(dto);
  }

  async cancel(
    id: string,
    data: CancelCompensationComponentRequestDto,
  ): Promise<CompensationComponent> {
    const dto = await this.service.cancel(id, data);
    return new CompensationComponent(dto);
  }
}
