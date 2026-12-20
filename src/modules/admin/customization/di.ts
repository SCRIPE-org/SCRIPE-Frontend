/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Customization Module DI Container
 *
 * Provides dependency injection for customization submodules:
 * Branding, Customizer Studio, Tenant Settings
 *
 * Aligns with the Customization microservice backend.
 * Backend API: CUSTOMIZATION
 */
import { getModuleApiService } from "@core/services/api-factory";

// Services
import { CustomizationService } from "./tenant-settings/src/data/services/CustomizationService";
import { TenantSettingsService } from "./tenant-settings/src/data/services/TenantSettingsService";

// Repositories
import { CustomizationRepository } from "./tenant-settings/src/data/repositories/CustomizationRepository";
import { TenantSettingsRepository } from "./tenant-settings/src/data/repositories/TenantSettingsRepository";

// Interfaces
import type { ICustomizationRepository } from "./tenant-settings/src/domain/interfaces/ICustomizationRepository";
import type { ICustomizationService } from "./tenant-settings/src/domain/interfaces/ICustomizationService";
import type { ITenantSettingsRepository } from "./tenant-settings/src/domain/interfaces/ITenantSettingsRepository";
import type { ITenantSettingsService } from "./tenant-settings/src/domain/interfaces/ITenantSettingsService";

export interface CustomizationContainer {
  // Services (directly exposed for settings/studio layers)
  customizationService: ICustomizationService;
  tenantSettingsService: ITenantSettingsService;
  // Repositories
  customizationRepository: ICustomizationRepository;
  tenantSettingsRepository: ITenantSettingsRepository;
}

let _container: CustomizationContainer | null = null;

/**
 * Get the customization container (lazy initialization)
 * Uses CUSTOMIZATION API service — separate microservice
 */
export function getCustomizationContainer(): CustomizationContainer {
  if (typeof window === "undefined") {
    const dummyProxy = new Proxy({} as any, {
      get() {
        return () => Promise.resolve({});
      },
    });
    return {
      customizationService: dummyProxy,
      tenantSettingsService: dummyProxy,
      customizationRepository: dummyProxy,
      tenantSettingsRepository: dummyProxy,
    };
  }

  if (!_container) {
    const apiService = getModuleApiService("CUSTOMIZATION");

    const customizationService = new CustomizationService(apiService);
    const tenantSettingsService = new TenantSettingsService(apiService);

    _container = {
      customizationService,
      tenantSettingsService,
      customizationRepository: new CustomizationRepository(customizationService),
      tenantSettingsRepository: new TenantSettingsRepository(tenantSettingsService),
    };
  }

  return _container;
}

/**
 * Customization container accessor (for use in components)
 */
export const customizationContainer = {
  get customizationService() {
    return getCustomizationContainer().customizationService;
  },
  get customizationRepository() {
    return getCustomizationContainer().customizationRepository;
  },
  get tenantSettingsService() {
    return getCustomizationContainer().tenantSettingsService;
  },
  get tenantSettingsRepository() {
    return getCustomizationContainer().tenantSettingsRepository;
  },
};
