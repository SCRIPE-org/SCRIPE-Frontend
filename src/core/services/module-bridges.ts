/**
 * @file module-bridges.ts
 * @description Cross-module service bridges.
 *
 * WHY THIS EXISTS
 * ---------------
 * Modules must not statically import each other (FE-018). The original escape hatch was a
 * runtime component registry (`@core/common/component-registry`): a module barrel called
 * `registerComponent(...)` at import time, and a consumer in another module called
 * `getComponent(...)` to retrieve it.
 *
 * That contract was never actually satisfied. Registration is a *side effect of importing the
 * barrel*, and the routes that consume these services never import the barrels — every route
 * deep-imports the one view it renders. `@modules/identity`, `@modules/customization` and
 * `@modules/entitlements` were imported by nothing at all, so their keys were never registered.
 * The result was a set of features that looked implemented and silently did nothing:
 *
 *   - subscriptions never fetched the tenant admin email (`enabled: !!tenantRepository` was false)
 *   - the receipt download threw "Download receipt service not available"
 *   - the dashboard theme studio could not persist
 *
 * These bridges replace the lookup with a real, statically-resolvable dependency, while keeping
 * the module boundary intact: the dependency direction is core -> module (allowed), never
 * module -> module (forbidden). This mirrors the existing `@core/hooks/use-auth-bridge`.
 *
 * Feature accessors load their dependencies on demand. Authentication already runs at startup
 * and uses the registered provider so consumers share its session state.
 */

import { getRegisteredAuthServices } from "./auth-container-registry";
import type {
  TenantOverviewLayoutDto,
  UpdateTenantOverviewLayoutRequest,
} from "@core/common/types/tenant-settings.types";
import type { ITenantRepository } from "@modules/identity/tenants/src/domain/interfaces/ITenantRepository";
import type { IPermissionRepository } from "@modules/identity/permissions/src/domain/interfaces/IPermissionRepository";

/**
 * Resolves the identity module's tenant repository.
 *
 * Call it inside an async boundary (a react-query `queryFn`, an event handler, a mutation),
 * never during render.
 */
export async function getTenantRepository(): Promise<ITenantRepository> {
  const { identityContainer } = await import("@modules/identity/di");
  return identityContainer.tenantRepository;
}

/**
 * Resolves the identity module's permission repository lazily so shared hooks in `@core`
 * never hold static value imports on `@modules/identity/di` (`FE-039`).
 */
export async function getPermissionRepository(): Promise<IPermissionRepository> {
  const { identityContainer } = await import("@modules/identity/di");
  return identityContainer.permissionRepository;
}

/**
 * Downloads a subscription billing receipt through the entitlements module.
 *
 * @param tenantId The tenant whose receipt is being downloaded.
 * @returns The receipt blob and its server-provided filename.
 */
export async function downloadSubscriptionReceipt(
  tenantId: string,
): Promise<{ blob: Blob; filename: string }> {
  const { entitlementsContainer } = await import("@modules/entitlements/di");
  return entitlementsContainer.subscriptionRepository.downloadReceipt(tenantId);
}

/**
 * Fetches the authenticated tenant's live typed display defaults and concurrency `rowVersion`
 * directly from the customization settings endpoint so tenant-wide updates never rely on
 * an invalidated cache entry or local browser mirror.
 */
export async function getMyTenantSettingsSnapshot(): Promise<{
  defaultThemeMode: "light" | "dark" | "system" | null;
  defaultLanguage: "en" | "ar" | null;
  defaultSidebarCollapsed: boolean | null;
  rowVersion: string | null;
}> {
  const { customizationContainer } = await import("@modules/customization/di");
  const { resolveTenantDisplayDefaults } = await import("@core/common/dashboard-theme-prefs");
  const result = await customizationContainer.tenantSettingsRepository.getMySettings();
  if (result.kind === "err") {
    throw result.error;
  }
  const resolved = resolveTenantDisplayDefaults(result.value);
  return {
    defaultThemeMode: resolved.theme,
    defaultLanguage: resolved.language,
    defaultSidebarCollapsed:
      resolved.sidebarCollapsed !== undefined ? resolved.sidebarCollapsed : null,
    rowVersion: result.value.rowVersion ?? null,
  };
}

/**
 * Persists typed tenant display defaults through the customization module.
 *
 * @param prefs Typed default display preferences (never writes legacy `DashboardThemeJson`).
 * @param rowVersion Optional optimistic concurrency token from live settings.
 */
export async function saveTenantDisplayPrefs(
  prefs: {
    defaultThemeMode: string;
    defaultLanguage: string;
    defaultSidebarCollapsed: boolean;
  },
  rowVersion?: string | null,
): Promise<void> {
  const { customizationContainer } = await import("@modules/customization/di");
  await customizationContainer.customizationService.saveTenantDisplayPrefs(prefs, rowVersion);
}

/**
 * Fetches the governed Tenant Command Center (`/overview`) widget layout and concurrency `rowVersion`
 * from `GET /api/v1/tenant-settings/overview-layout` via the customization module boundary.
 */
export async function getTenantOverviewLayout(): Promise<TenantOverviewLayoutDto> {
  const { customizationContainer } = await import("@modules/customization/di");
  const result = await customizationContainer.tenantSettingsRepository.getOverviewLayout();
  if (result.kind === "err") {
    throw result.error;
  }
  return result.value;
}

/**
 * Persists the governed Tenant Command Center (`/overview`) widget layout (`widgets` only — XOR rule)
 * via `PUT /api/v1/tenant-settings/overview-layout`.
 */
export async function updateTenantOverviewLayout(
  request: UpdateTenantOverviewLayoutRequest,
): Promise<TenantOverviewLayoutDto> {
  const { customizationContainer } = await import("@modules/customization/di");
  const result =
    await customizationContainer.tenantSettingsRepository.updateOverviewLayout(request);
  if (result.kind === "err") {
    throw result.error;
  }
  return result.value;
}

/**
 * Resolve the current principal through the auth provider registered by AppProvider.
 */
export async function getAuthRepository(): Promise<
  import("@core/hooks/use-authorization-sync").PrincipalRefreshRepository | null
> {
  return resolveAuthBridgeRepository();
}

/**
 * Resolves the full `IAuthRepository` lazily through the auth registry so `@core/hooks`
 * can invoke session logout/impersonation outside `<ServiceProvider>` without holding a
 * static runtime import (`FE-039`).
 */
export async function resolveAuthBridgeRepository(): Promise<
  import("@modules/auth/core/domain/interfaces/IAuthRepository").IAuthRepository | null
> {
  try {
    return getRegisteredAuthServices()?.authRepository ?? null;
  } catch {
    return null;
  }
}

/**
 * Refreshes the active session access token lazily through the auth registry,
 * clearing client tokens if refresh fails. Keeps business module DI containers
 * free of static cross-module imports (`FE-018`).
 */
export async function refreshSessionAccessToken(): Promise<string | null> {
  const authRepository = getRegisteredAuthServices()?.authRepository;
  if (!authRepository) return null;
  const result = await authRepository.refreshToken();
  if (result.kind === "err") {
    authRepository.clearTokens();
    return null;
  }
  return result.value.accessToken;
}
