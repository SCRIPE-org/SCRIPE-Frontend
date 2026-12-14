import type { IAuthRepository } from "@modules/auth/core/domain/interfaces/IAuthRepository";
import type { IAuthService } from "@modules/auth/core/domain/interfaces/IAuthService";
import type {
  IAccountSetupRepository,
  IPasswordResetRepository,
  ISsoRepository,
  ITenantResolutionRepository,
} from "@modules/auth/core/domain/interfaces";

/**
 * Contract describing auth services resolved at runtime via `@modules/auth`.
 * Typed via `import type` so `@core/providers/service-provider` stays free of static
 * runtime imports from `@modules/auth` (`FE-039`).
 */
export interface CoreAuthServices {
  authService: IAuthService;
  authRepository: IAuthRepository;
  tenantResolutionRepository: ITenantResolutionRepository;
  ssoRepository: ISsoRepository;
  passwordResetRepository: IPasswordResetRepository;
  accountSetupRepository: IAccountSetupRepository;
}

type AuthContainerProvider = () => CoreAuthServices;

let authContainerProvider: AuthContainerProvider | null = null;

/**
 * Registers the auth DI container provider at application startup (`@modules/auth`).
 */
export function registerAuthContainerProvider(provider: AuthContainerProvider): void {
  authContainerProvider = provider;
}

/**
 * Synchronously resolves the registered auth services when `@modules/auth` has loaded,
 * returning `null` in isolated harnesses that mount without `@modules/auth`.
 */
export function getRegisteredAuthServices(): CoreAuthServices | null {
  return authContainerProvider ? authContainerProvider() : null;
}

/**
 * Clears the registered auth container provider (for isolated unit test teardown).
 */
export function resetAuthContainerProviderForTesting(): void {
  authContainerProvider = null;
}
