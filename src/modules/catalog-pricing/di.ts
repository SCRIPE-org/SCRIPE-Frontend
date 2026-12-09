/**
 * CatalogPricing Module Dependency Injection Container
 *
 * Sovereign Clean Architecture container independent of Venue/FacilityOperations.
 * View -> ViewModel (hook) -> Repository -> Service -> IApiService -> HTTP
 */

import { getModuleApiService } from "@/core/services/api-factory";
import { getAuthContainer } from "@modules/auth/di";
import { useAppStore } from "@core/store/useAppStore";
import { queryClient } from "@core/query-client";
import type { IApiService } from "@core/interfaces/api.interface";

import { CatalogPricingService } from "./src/data/services/CatalogPricingService";
import { CatalogScopeLookupService } from "./src/data/services/CatalogScopeLookupService";
import { CatalogPricingRepository } from "./src/data/repositories/CatalogPricingRepository";
import { CatalogScopeLookupRepository } from "./src/data/repositories/CatalogScopeLookupRepository";
import type { ICatalogPricingService } from "./src/domain/interfaces/ICatalogPricingService";
import type { ICatalogPricingRepository } from "./src/domain/interfaces/ICatalogPricingRepository";
import type {
  ICatalogScopeLookupRepository,
  ICatalogScopeLookupService,
} from "./src/domain/interfaces/ICatalogScopeLookupService";

const wiredLifecycleApis = new WeakSet<IApiService>();

function wireModuleApiLifecycle(api: IApiService): void {
  if (wiredLifecycleApis.has(api)) return;
  wiredLifecycleApis.add(api);

  if (typeof api.setRefreshHandler === "function") {
    api.setRefreshHandler(async () => {
      const { authRepository } = getAuthContainer();
      const result = await authRepository.refreshToken();
      if (result.kind === "err") {
        authRepository.clearTokens();
        return null;
      }
      return result.value.accessToken;
    });
  }

  if (typeof api.setLogoutHandler === "function") {
    api.setLogoutHandler(() => {
      useAppStore.getState().logout();
      queryClient.clear();
    });
  }
}

export interface CatalogPricingContainer {
  catalogPricingService: ICatalogPricingService;
  catalogPricingRepository: ICatalogPricingRepository;
  scopeLookupService: ICatalogScopeLookupService;
  scopeLookupRepository: ICatalogScopeLookupRepository;
}

let _container: CatalogPricingContainer | null = null;

export function getCatalogPricingContainer(): CatalogPricingContainer {
  if (!_container) {
    const catalogPricingApi = getModuleApiService("CATALOGPRICING");
    const organizationCoreApi = getModuleApiService("ORGANIZATIONCORE");
    const partyKernelApi = getModuleApiService("PARTYKERNEL");

    wireModuleApiLifecycle(catalogPricingApi);
    wireModuleApiLifecycle(organizationCoreApi);
    wireModuleApiLifecycle(partyKernelApi);

    const catalogPricingService = new CatalogPricingService(catalogPricingApi);
    const catalogPricingRepository = new CatalogPricingRepository(catalogPricingService);
    const scopeLookupService = new CatalogScopeLookupService(
      organizationCoreApi,
      partyKernelApi,
    );
    const scopeLookupRepository = new CatalogScopeLookupRepository(scopeLookupService);

    _container = {
      catalogPricingService,
      catalogPricingRepository,
      scopeLookupService,
      scopeLookupRepository,
    };
  }

  return _container;
}

export const catalogPricingContainer = {
  get catalogPricingService() {
    return getCatalogPricingContainer().catalogPricingService;
  },
  get catalogPricingRepository() {
    return getCatalogPricingContainer().catalogPricingRepository;
  },
  get scopeLookupService() {
    return getCatalogPricingContainer().scopeLookupService;
  },
  get scopeLookupRepository() {
    return getCatalogPricingContainer().scopeLookupRepository;
  },
};
