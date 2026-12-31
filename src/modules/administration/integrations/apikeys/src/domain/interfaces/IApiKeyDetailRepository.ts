import type { ApiKeyDetail, UpdateApiKeyDetailRequest } from "../entities/ApiKeyDetail";
import type { ApiKeyStats } from "../entities/ApiKeyStats";
import type { ApiKeyChartDataPoint } from "../entities/ApiKeyChartData";
import type { ApiKeyActivityEntry } from "../entities/ApiKeyActivity";
import type { CreateApiKeyResult } from "../entities/ApiKey";
import type { ActivityParams, ChartParams } from "./IApiKeyDetailService";

/**
 * Domain repository contract for API key detail, telemetry, and lifecycle mutations.
 */
export interface IApiKeyDetailRepository {
  getById(id: string): Promise<ApiKeyDetail>;
  update(id: string, request: UpdateApiKeyDetailRequest, idempotencyKey?: string): Promise<void>;
  rotate(id: string, idempotencyKey?: string): Promise<CreateApiKeyResult>;
  getStats(id: string): Promise<ApiKeyStats>;
  getChartData(id: string, params: ChartParams): Promise<ApiKeyChartDataPoint[]>;
  getActivity(
    id: string,
    params: ActivityParams,
  ): Promise<{ items: ApiKeyActivityEntry[]; totalCount: number }>;
  deletePermanently(id: string, idempotencyKey?: string): Promise<void>;
}
