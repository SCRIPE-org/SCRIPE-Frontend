import type { ApiKeyDetailData, UpdateApiKeyDetailRequest } from "../entities/ApiKeyDetail";
import type { ApiKeyStatsData } from "../entities/ApiKeyStats";
import type { ApiKeyChartDataPoint } from "../entities/ApiKeyChartData";
import type { ApiKeyActivityEntry } from "../entities/ApiKeyActivity";
import type { ApiKeyInsights, ApiKeyInsightsParams } from "../entities/ApiKeyInsights";
import type { ApiKeyUnlockedEndpoints } from "../entities/ApiKeyEndpoints";
import type { CreateApiKeyResult } from "../entities/ApiKey";

/**
 * Documentation for module export
 */
export interface ChartParams {
  granularity: "hourly" | "daily";
  startDate?: string;
  endDate?: string;
  endpoint?: string;
  statusCodeGroup?: string;
}

/**
 * Documentation for module export
 */
export interface ActivityParams {
  page: number;
  pageSize: number;
  endpoint?: string;
  method?: string;
  statusCode?: number;
  startDate?: string;
  endDate?: string;
  sortBy?: string;
  sortDesc?: boolean;
}

/**
 * Documentation for module export
 */
export interface IApiKeyDetailService {
  getById(id: string): Promise<ApiKeyDetailData>;
  update(id: string, request: UpdateApiKeyDetailRequest, idempotencyKey?: string): Promise<void>;
  rotate(id: string, idempotencyKey?: string): Promise<CreateApiKeyResult>;
  getStats(id: string): Promise<ApiKeyStatsData>;
  getChartData(id: string, params: ChartParams): Promise<ApiKeyChartDataPoint[]>;
  getActivity(
    id: string,
    params: ActivityParams,
  ): Promise<{ items: ApiKeyActivityEntry[]; totalCount: number }>;
  getInsights(id: string, params?: ApiKeyInsightsParams): Promise<ApiKeyInsights>;
  getUnlockedEndpoints(id: string): Promise<ApiKeyUnlockedEndpoints>;
  deletePermanently(id: string, idempotencyKey?: string): Promise<void>;
}
