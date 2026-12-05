import type { IApiService } from "@/core/interfaces/api.interface";
import { ICompensationComponentService } from "../../domain/interfaces/ICompensationComponentService";
import {
  CompensationComponentDto,
  CreateCompensationComponentRequestDto,
  UpdateCompensationComponentRequestDto,
  ReviseCompensationComponentRequestDto,
  CancelCompensationComponentRequestDto,
  CompensationComponentsSummaryDto,
  CompensationComponentCategory,
} from "../models/CompensationComponentModels";
import { COMPENSATION_COMPONENT_ENDPOINTS } from "./compensation-component.endpoints";

export class CompensationComponentService implements ICompensationComponentService {
  constructor(private readonly api: IApiService) {}

  async getByStaffMemberId(
    staffMemberId: string,
    category?: CompensationComponentCategory,
    activeOnly?: boolean,
  ): Promise<CompensationComponentDto[]> {
    return this.api.get<CompensationComponentDto[]>(
      COMPENSATION_COMPONENT_ENDPOINTS.LIST(staffMemberId, category, activeOnly),
    );
  }

  async getSummary(
    staffMemberId: string,
    asOfDate?: string,
  ): Promise<CompensationComponentsSummaryDto> {
    return this.api.get<CompensationComponentsSummaryDto>(
      COMPENSATION_COMPONENT_ENDPOINTS.SUMMARY(staffMemberId, asOfDate),
    );
  }

  async create(data: CreateCompensationComponentRequestDto): Promise<CompensationComponentDto> {
    return this.api.post<CompensationComponentDto>(COMPENSATION_COMPONENT_ENDPOINTS.CREATE, data);
  }

  async update(
    id: string,
    data: UpdateCompensationComponentRequestDto,
  ): Promise<CompensationComponentDto> {
    return this.api.put<CompensationComponentDto>(
      COMPENSATION_COMPONENT_ENDPOINTS.UPDATE(id),
      data,
    );
  }

  async revise(
    id: string,
    data: ReviseCompensationComponentRequestDto,
  ): Promise<CompensationComponentDto> {
    return this.api.post<CompensationComponentDto>(
      COMPENSATION_COMPONENT_ENDPOINTS.REVISE(id),
      data,
    );
  }

  async cancel(
    id: string,
    data: CancelCompensationComponentRequestDto,
  ): Promise<CompensationComponentDto> {
    return this.api.post<CompensationComponentDto>(
      COMPENSATION_COMPONENT_ENDPOINTS.CANCEL(id),
      data,
    );
  }
}
