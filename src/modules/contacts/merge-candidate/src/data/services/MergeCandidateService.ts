/**
 * MergeCandidate Service
 *
 * Handles all API calls for MergeCandidate.
 * Returns Models (DTOs) - Repository uses Mapper to convert to Entities.
 */
import type { IApiService } from "@core/interfaces/api.interface";
import { buildUrl } from "@/core/config/api-endpoints/_shared";
import { MERGE_CANDIDATE_ENDPOINTS } from "./merge-candidate.endpoints";
import {
  MergeCandidateModel,
  type MergeCandidateJson,
  type MergeCandidateListResponseJson,
} from "../models/MergeCandidateModel";
import type {
  IMergeCandidateService,
  MergeCandidateListResult,
} from "../../domain/interfaces/IMergeCandidateService";

/**
 * Service implementation for MergeCandidate operations
 */
export class MergeCandidateService implements IMergeCandidateService {
  constructor(private readonly api: IApiService) {}

  async getAll(params: {
    page: number;
    pageSize: number;
    search?: string;
    contactId?: string;
  }): Promise<MergeCandidateListResult> {
    const url = buildUrl(MERGE_CANDIDATE_ENDPOINTS.LIST, {
      page: params.page,
      pageSize: params.pageSize,
      search: params.search,
      contactId: params.contactId,
    });

    const response = await this.api.get<MergeCandidateListResponseJson>(url);

    return {
      items: response.items.map((json) => MergeCandidateModel.fromJson(json)),
      totalCount: response.totalCount,
      page: response.pageNumber,
      pageSize: response.pageSize,
      totalPages: response.totalPages,
      hasNextPage: response.hasNextPage,
      hasPreviousPage: response.hasPreviousPage,
    };
  }

  async getById(id: string): Promise<MergeCandidateModel> {
    const json = await this.api.get<MergeCandidateJson>(MERGE_CANDIDATE_ENDPOINTS.BY_ID(id));
    return MergeCandidateModel.fromJson(json);
  }

  async create(data: Record<string, unknown>): Promise<{ id: string }> {
    return this.api.post<{ id: string }>(MERGE_CANDIDATE_ENDPOINTS.CREATE, data);
  }

  async update(id: string, data: Record<string, unknown>): Promise<void> {
    await this.api.put(MERGE_CANDIDATE_ENDPOINTS.UPDATE(id), data);
  }

  async delete(id: string): Promise<void> {
    await this.api.delete(MERGE_CANDIDATE_ENDPOINTS.DELETE(id));
  }
}
