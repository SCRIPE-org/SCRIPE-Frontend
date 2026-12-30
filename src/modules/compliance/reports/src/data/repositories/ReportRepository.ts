/**
 * Report Repository — calls service, maps models → domain entities.
 * Implements IReportRepository.
 */
import type { BlobDownloadResult } from "@core/interfaces/api.interface";
import type { IReportRepository } from "../../domain/interfaces/IReportRepository";
import type { IReportService, ReportParams } from "../../domain/interfaces/IReportService";
import type { ComplianceReport } from "../../domain/entities/ComplianceReport";
import type { GenerateReportRequest } from "../../domain/entities/ComplianceReport";
import type { PagedResult } from "@core/interfaces/common.interface";
import { ReportMapper } from "../mappers/ReportMapper";

/**
 * Repository layer implementing client request queries for report.
 * Calls base API service routines and resolves DTO objects mapping to domain entities.
 */
export class ReportRepository implements IReportRepository {
  constructor(private readonly service: IReportService) {}

  async getAll(params: ReportParams): Promise<PagedResult<ComplianceReport>> {
    const result = await this.service.getAll(params);
    return {
      ...result,
      items: result.items.map(ReportMapper.toEntity),
    };
  }

  async generate(data: GenerateReportRequest): Promise<string> {
    const result = await this.service.generate(data);
    return result.id;
  }

  async getById(id: string): Promise<ComplianceReport> {
    const model = await this.service.getById(id);
    return ReportMapper.toEntity(model);
  }

  download(id: string, format?: string): Promise<Blob> {
    return this.service.download(id, format);
  }

  downloadWithMeta(id: string, format?: string, signal?: AbortSignal): Promise<BlobDownloadResult> {
    return this.service.downloadWithMeta(id, format, signal);
  }

  downloadByUrl(url: string, signal?: AbortSignal): Promise<BlobDownloadResult> {
    return this.service.downloadByUrl(url, signal);
  }
}
