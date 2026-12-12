import { NotificationService } from "./services/notification.service";
import { PublicApiService } from "./services/public-api.service";
import { NavigationRepository } from "./navigation";
import { DataExchangeService } from "./data-exchange/data/services/DataExchangeService";
import { DataExchangeRepository } from "./data-exchange/data/repositories/DataExchangeRepository";
import { ReportExportService } from "./reporting/data/services/ReportExportService";
import { ReportExportRepository } from "./reporting/data/repositories/ReportExportRepository";
import { MediaUploadService } from "./media/data/services/MediaUploadService";
import { MediaUploadRepository } from "./media/data/repositories/MediaUploadRepository";
import { CurrencyRatesService } from "./currency/data/services/CurrencyRatesService";
import { CurrencyRatesRepository } from "./currency/data/repositories/CurrencyRatesRepository";
import { useAppStore } from "./store/useAppStore";
import type { IApiService } from "./interfaces/api.interface";
import type { IPublicApiService } from "./interfaces/public-api.interface";
import type { INavigationRepository } from "./navigation";
import type { IDataExchangeRepository } from "./data-exchange/domain/interfaces/IDataExchangeRepository";
import type { IReportExportRepository } from "./reporting/domain/interfaces/IReportExportRepository";
import type { IMediaUploadRepository } from "./media/domain/interfaces/IMediaUploadRepository";
import type { ICurrencyRatesRepository } from "./currency/domain/interfaces/ICurrencyRatesRepository";
import { getBaseApiService } from "./services/api-factory";

/**
 * Core Dependency Injection Container
 *
 * Single source of truth for core service instantiation.
 *
 * Clean Architecture:
 *  - Core owns: ApiService, PublicApiService, NotificationService, NavigationRepository
 *  - Auth module owns its own services/repos (see modules/auth/di.ts)
 *  - ServiceProvider wraps this for React context access
 */
export interface CoreContainer {
  apiService: IApiService;
  publicApiService: IPublicApiService;
  notificationService: NotificationService;
  /** Navigation data access — implements INavigationRepository (JIT caching, access checks) */
  navigationRepository: INavigationRepository;
  /** Universal metadata-driven Data Exchange Studio repository */
  dataExchangeRepository: IDataExchangeRepository;
  /** Canonical synchronous and async 202 report export repository */
  reportExportRepository: IReportExportRepository;
  /** Core shared media upload repository */
  mediaUploadRepository: IMediaUploadRepository;
  /** Core shared currency exchange rates repository */
  currencyRatesRepository: ICurrencyRatesRepository;
}

// Singleton instance
let container: CoreContainer | null = null;

/**
 * Initialise core container (called once at app startup via getCoreContainer).
 */
function initContainer(): CoreContainer {
  const apiService = getBaseApiService();
  const notificationService = new NotificationService();
  const publicApiService = new PublicApiService(apiService);
  const navigationRepository = new NavigationRepository(apiService);
  const dataExchangeService = new DataExchangeService(apiService);
  const tenantAwareApi = apiService as IApiService & {
    getTenantContext?: () => string | null;
  };
  const dataExchangeRepository = new DataExchangeRepository(dataExchangeService, () => {
    const state = useAppStore?.getState?.();
    const tenant =
      tenantAwareApi.getTenantContext?.() ??
      state?.user?.tenantId ??
      (state?.user === undefined ? state?.tenantCode : null) ??
      "platform";
    const user = state?.user?.id ?? "anon";
    return `${tenant}:${user}`;
  });

  const reportExportRepository = new ReportExportRepository(new ReportExportService(apiService));
  const mediaUploadRepository = new MediaUploadRepository(new MediaUploadService(apiService));
  const currencyRatesRepository = new CurrencyRatesRepository(new CurrencyRatesService(apiService));

  return {
    apiService,
    publicApiService,
    notificationService,
    navigationRepository,
    dataExchangeRepository,
    reportExportRepository,
    mediaUploadRepository,
    currencyRatesRepository,
  };
}

/**
 * Get the core container singleton.
 */
export function getCoreContainer(): CoreContainer {
  if (!container) {
    container = initContainer();
  }
  return container;
}

/**
 * Returns the initialized core container without forcing instantiation, or null if not yet created.
 */
export function peekCoreContainer(): CoreContainer | null {
  return container;
}
