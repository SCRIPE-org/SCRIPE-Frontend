import type { IApiService } from "@core/interfaces/api.interface";
import { buildUrl } from "@/core/config/api-endpoints/_shared";
import type { ILogsService } from "../../domain/interfaces/ILogsService";
import type { PluginExecutionLogModel, PagedResult } from "../models/LogsModels";
import { LOGS_ENDPOINTS } from "./logs.endpoints";

/**
 * Http API network service for logs.
 * Maps request properties to core endpoint paths and delegates HTTP client fetching calls.
 */
export class LogsService implements ILogsService {
  constructor(private readonly api: IApiService) {}

  getLogs(
    installationId: string,
    page: number,
    pageSize: number,
    sortBy?: string,
    sortDirection?: "asc" | "desc",
  ): Promise<PagedResult<PluginExecutionLogModel>> {
    const url = buildUrl(LOGS_ENDPOINTS.LOGS(installationId), {
      page,
      pageSize,
      sortBy,
      sortDirection: sortBy ? sortDirection : undefined,
    });
    return this.api.get<PagedResult<PluginExecutionLogModel>>(url);
  }
}
