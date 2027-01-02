import type {
  SsoCallbackResult,
  SsoDiscoveryResult,
  SsoProvider,
} from "../../domain/entities/SsoProvider";
import { SsoProvider as SsoProviderEntity } from "../../domain/entities/SsoProvider";
import type {
  SsoCallbackResultDto,
  SsoDiscoveryResultDto,
  SsoProviderDto,
} from "../models/SsoModels";

export class SsoMapper {
  /** Maps an API provider DTO to the domain `SsoProvider` entity. */
  static providerToDomain(model: SsoProviderDto): SsoProvider {
    return new SsoProviderEntity({
      id: model.id ?? "",
      name: model.name ?? "",
      slug: model.slug ?? "",
      protocol: model.protocol ?? "oidc",
      iconUrl: model.iconUrl ?? null,
      buttonColor: model.buttonColor ?? null,
      buttonLabel: model.buttonLabel ?? null,
      displayOrder: model.displayOrder ?? 0,
      isActive: model.isActive ?? true,
      trustIdpMfa: model.trustIdpMfa ?? false,
      scope: model.scope ?? "Global",
    });
  }

  /** Maps an API callback response DTO to the domain `SsoCallbackResult`. */
  static callbackResultToDomain(dto: SsoCallbackResultDto): SsoCallbackResult {
    return {
      purpose: dto.purpose,
      protocol: dto.protocol ?? null,
      returnOrigin: dto.returnOrigin ?? null,
      returnPath: dto.returnPath ?? null,
      type: dto.type,
      linked: Boolean(dto.linked),
      handoffCode: dto.handoffCode ?? null,
      handoffState: dto.handoffState ?? null,
      accessToken: dto.accessToken,
      refreshToken: dto.refreshToken,
      expiresAt: dto.expiresAt,
      providerName: dto.providerName ?? "",
      email: dto.email ?? "",
      subscriptionStatus: dto.subscriptionStatus,
      gracePhase: dto.gracePhase,
      editionName: dto.editionName,
      requires2FA: Boolean(dto.requires2FA),
      twoFactorPendingToken: dto.twoFactorPendingToken ?? null,
      staySignedIn: Boolean(dto.staySignedIn),
      mustChangePassword: Boolean(dto.mustChangePassword),
      requireMfaEnrollment: Boolean(dto.requireMfaEnrollment),
      requiresWorkspaceSelection: dto.requiresWorkspaceSelection,
      availableWorkspaces: dto.availableWorkspaces,
      token: dto.token,
      providerKey: dto.providerKey,
      identityProviderId: dto.identityProviderId,
    };
  }

  /** Maps a domain discovery DTO to `SsoDiscoveryResult`, sorting providers by `displayOrder`. */
  static discoveryResultToDomain(
    dto: SsoDiscoveryResultDto | null | undefined,
    fallbackDomain: string,
  ): SsoDiscoveryResult {
    const normalizedFallback = fallbackDomain.trim().toLowerCase();
    if (!dto || !dto.found) {
      return {
        found: false,
        enforced: false,
        tenantId: null,
        tenantName: null,
        domain: (dto?.domain ?? normalizedFallback).trim().toLowerCase(),
        providers: [],
      };
    }

    const providers = (dto.providers ?? [])
      .map(SsoMapper.providerToDomain)
      .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));

    return {
      found: providers.length > 0,
      enforced: Boolean(dto.enforced) && providers.length > 0,
      tenantId: dto.tenantId ?? null,
      tenantName: dto.tenantName ?? null,
      domain: (dto.domain ?? normalizedFallback).trim().toLowerCase(),
      providers,
    };
  }
}
