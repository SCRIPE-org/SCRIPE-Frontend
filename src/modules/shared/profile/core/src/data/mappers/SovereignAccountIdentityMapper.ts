/**
 * SovereignAccountIdentityMapper
 *
 * Pure DTO-to-entity mapping helpers for account context, identity dossier,
 * security posture, and active session fleet slices.
 */
import { mapPasswordPolicyDto } from "@core/common/password-policy";
import type {
  AccountPrincipalContext,
  AvailableSsoProvider,
  ClubMembershipSummary,
  SecurityPostureCheckItem,
  SovereignAccountContext,
  SovereignAccountFeatureFlags,
  SovereignDossierSlice,
  SovereignSecuritySlice,
  SovereignSessionsSlice,
} from "../../domain/entities/SovereignAccountEntities";

/* eslint-disable @typescript-eslint/no-explicit-any */

interface RawAccountMembershipDto {
  tenantId?: string | null;
  tenantName?: string | null;
  clubName?: string | null;
  editionName?: string | null;
  branchName?: string | null;
  roleTitle?: string | null;
  roleName?: string | null;
  status?: string | null;
  isPrimary?: boolean | null;
}

function mapFeatureFlags(raw: any): SovereignAccountFeatureFlags {
  const flags = raw && typeof raw === "object" ? raw : {};
  return {
    integrationsEnabled: flags.integrationsEnabled !== false,
    twoFactorEnabled: flags.twoFactorEnabled !== false,
    externalSsoEnabled: flags.externalSsoEnabled !== false,
    vacationDelegationEnabled: flags.vacationDelegationEnabled !== false,
    planAndQuotasEnabled: flags.planAndQuotasEnabled !== false,
  };
}

function mapPostureChecklist(raw: any): SecurityPostureCheckItem[] {
  return (raw.hardeningChecklist ?? raw.postureChecklist ?? []).map((c: any) => ({
    key: c.key,
    labelKey: c.labelKey ?? c.label ?? c.key,
    completed: Boolean(c.completed),
    weight: Number(c.weight ?? 0),
    targetRoute: c.targetRoute ?? "/account/security",
  }));
}

/**
 * Maps raw API principal scope metadata into `AccountPrincipalContext`.
 */
export function mapPrincipalContext(raw: any): AccountPrincipalContext | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const rawKind = String(raw.principalKind ?? "");
  const isSuperAdmin = Boolean(raw.isSuperAdmin);
  const principalKind: "PlatformAdmin" | "TenantUser" =
    rawKind === "PlatformAdmin" ? "PlatformAdmin" : "TenantUser";
  return {
    principalKind,
    isSuperAdmin,
    controlPlaneLabel: String(raw.controlPlaneLabel ?? ""),
    activeTenantId: raw.activeTenantId ?? null,
    activeTenantName: raw.activeTenantName ?? null,
    activeBranchId: raw.activeBranchId ?? null,
    activeBranchName: raw.activeBranchName ?? null,
    isSolePrimaryOwner: Boolean(raw.isSolePrimaryOwner),
    hasStandingRootAuthority: Boolean(raw.hasStandingRootAuthority),
    availableBranches: Array.isArray(raw.availableBranches)
      ? raw.availableBranches.map((b: any) => ({
          branchId: String(b.branchId ?? b.id ?? ""),
          branchName: String(b.branchName ?? b.name ?? ""),
          isCurrent: Boolean(b.isCurrent),
        }))
      : [],
  };
}

/**
 * Maps `/v1/account/context` payload into `SovereignAccountContext`.
 */
export function mapAccountContext(raw: any): SovereignAccountContext {
  const p = raw.admin ?? raw.profile ?? {};
  const hud = raw.telemetryHud ?? raw;
  return {
    adminId: String(p.id ?? raw.adminId ?? ""),
    tenantId: p.tenantId ?? raw.tenantId ?? null,
    username: p.username ?? raw.username ?? "",
    fullName:
      raw.fullName ?? (`${p.firstName ?? ""} ${p.lastName ?? ""}`.trim() || p.username || ""),
    email: p.email ?? raw.email ?? null,
    staffCode: p.staffCode ?? raw.staffCode ?? "",
    clubAffiliation:
      p.organizationAffiliation ??
      p.clubAffiliation ??
      raw.organizationAffiliation ??
      raw.clubAffiliation ??
      "",
    activeBranchName: hud.activeBranchName ?? p.activeBranchName ?? raw.activeBranchName ?? "",
    editionName: hud.activeEditionName ?? raw.editionName ?? p.editionName ?? "",
    isAvailableForOperations:
      hud.isAvailableForOperations ??
      p.isAvailableForOperations ??
      raw.isAvailableForOperations ??
      true,
    securityPostureScore: Number(
      hud.securityScore ?? raw.securityScore ?? raw.securityPostureScore ?? 0,
    ),
    postureChecklist: mapPostureChecklist(raw),
    activeSessionsCount: Number(hud.activeSessionsCount ?? raw.activeSessionsCount ?? 1),
    sudoActive: Boolean(hud.isSudoElevated ?? raw.sudoActive),
    sudoExpiresAtUtc: hud.sudoExpiresAtUtc ?? raw.sudoExpiresAtUtc ?? null,
    supportVerificationPin: hud.supportVerificationPin ?? raw.supportVerificationPin ?? "",
    principalContext: mapPrincipalContext(raw.principalContext),
    featureFlags: mapFeatureFlags(raw.featureFlags),
  };
}

/**
 * Maps `/v1/account/dossier` payload into `SovereignDossierSlice`.
 */
export function mapDossierSlice(raw: any): SovereignDossierSlice {
  const rawMemberships: RawAccountMembershipDto[] = Array.isArray(raw.organizationMemberships)
    ? raw.organizationMemberships
    : Array.isArray(raw.clubMemberships)
      ? raw.clubMemberships
      : [];
  return {
    id: String(raw.adminId ?? raw.id ?? ""),
    username: raw.username ?? "",
    firstName: raw.firstName ?? "",
    lastName: raw.lastName ?? "",
    email: raw.email ?? null,
    isEmailVerified: Boolean(raw.isEmailVerified ?? true),
    phoneNumber: raw.phoneNumber ?? null,
    profileImageUrl: raw.profileImageUrl ?? null,
    staffCode: raw.staffCode ?? null,
    bio: raw.bio ?? null,
    clubAffiliation: raw.organizationAffiliation ?? raw.clubAffiliation ?? null,
    activeBranchName: raw.activeBranchName ?? null,
    editionName: raw.editionName ?? null,
    isAvailableForOperations: Boolean(raw.isAvailableForOperations ?? true),
    securityScore: Number(raw.securityScore ?? 0),
    clubMemberships: rawMemberships.map(
      (m: RawAccountMembershipDto): ClubMembershipSummary => ({
        tenantId: String(m.tenantId ?? ""),
        clubName: m.tenantName ?? m.clubName ?? "",
        branchName: m.editionName ?? m.branchName ?? "",
        roleTitle: m.roleTitle ?? m.roleName ?? "",
        status: m.status ?? "Active",
        isPrimary: Boolean(m.isPrimary),
      }),
    ),
    customFields: (raw.customFields ?? []).map((cf: any) => ({
      key: cf.key ?? "",
      labelEn: cf.labelEn ?? cf.key ?? "",
      labelAr: cf.labelAr ?? null,
      placeholderEn: cf.placeholderEn ?? null,
      placeholderAr: cf.placeholderAr ?? null,
      valueType: cf.valueType ?? cf.fieldType ?? "text",
      isRequired: Boolean(cf.isRequired),
      sensitivity: Number(cf.sensitivity ?? 0),
      options: cf.options ?? null,
      optionsAr: cf.optionsAr ?? null,
      sortOrder: Number(cf.sortOrder ?? 0),
      currentValue: cf.currentValue ?? null,
    })),
    principalContext: mapPrincipalContext(raw.principalContext),
    rowVersion: raw.rowVersion ?? undefined,
  };
}

/**
 * Maps `/v1/account/security` payload into `SovereignSecuritySlice`.
 */
function mapAvailableSsoProviders(rawList: any): AvailableSsoProvider[] {
  if (!Array.isArray(rawList)) return [];
  return rawList
    .map((p: any): AvailableSsoProvider => ({
      encryptedId: String(p.encryptedId ?? p.id ?? ""),
      name: String(p.name ?? ""),
      slug: String(p.slug ?? ""),
      protocol: String(p.protocol ?? "oidc"),
      scope: String(p.scope ?? "Organization"),
      iconUrl: p.iconUrl ?? null,
      buttonColor: p.buttonColor ?? null,
      buttonLabel: p.buttonLabel ?? null,
      displayOrder: Number(p.displayOrder ?? 0),
      isLinked: Boolean(p.isLinked),
      linkedEmail: p.linkedEmail ?? null,
      linkedAtUtc: p.linkedAtUtc ?? null,
      externalLoginId: p.externalLoginId ? String(p.externalLoginId) : null,
    }))
    .filter((p) => p.encryptedId.length > 0)
    .sort((a, b) => a.displayOrder - b.displayOrder);
}

/** Maps raw `GET /api/v1/account/security` payloads into {@link SovereignSecuritySlice}. */
export function mapSecuritySlice(raw: any): SovereignSecuritySlice {
  const passkeysCount = Array.isArray(raw.passkeys)
    ? raw.passkeys.length
    : Number(raw.passkeysCount ?? raw.passkeyCount ?? 0);
  return {
    isTwoFactorEnabled: Boolean(raw.isTwoFactorEnabled),
    isTwoFactorFeatureEnabled: raw.isTwoFactorFeatureEnabled !== false,
    isSsoFeatureEnabled: raw.isSsoFeatureEnabled !== false,
    isSecurityPageEnabled: raw.isSecurityPageEnabled !== false,
    backupCodesRemaining: Number(raw.backupCodesRemaining ?? 0),
    passwordLastChangedUtc: raw.passwordLastChangedUtc ?? raw.passwordLastChanged ?? null,
    isPasswordExpired: Boolean(raw.isPasswordExpired),
    daysUntilPasswordExpiry:
      typeof raw.daysUntilPasswordExpiry === "number" ? raw.daysUntilPasswordExpiry : null,
    passkeyCount: passkeysCount,
    hardwareKeyCount: Number(raw.hardwareKeyCount ?? passkeysCount),
    securityPostureScore: Number(raw.securityScore ?? raw.securityPostureScore ?? 0),
    postureChecklist: mapPostureChecklist(raw),
    trustedCidrs: raw.allowedCidrs ?? raw.trustedCidrs ?? [],
    sudoActive: Boolean(raw.isSudoElevated ?? raw.sudoActiveUntilUtc ?? raw.sudoActive),
    sudoExpiresAtUtc: raw.sudoExpiresAtUtc ?? raw.sudoActiveUntilUtc ?? null,
    currentClientIp: raw.clientIpAddress ?? raw.currentClientIp ?? null,
    isCurrentIpAllowed: Boolean(raw.isClientIpAllowed ?? raw.isCurrentIpAllowed ?? true),
    availableSsoProviders: mapAvailableSsoProviders(raw.availableSsoProviders),
    passwordPolicy: raw.passwordPolicy ? mapPasswordPolicyDto(raw.passwordPolicy) : null,
    rowVersion: raw.rowVersion ?? undefined,
  };
}

/**
 * Maps `/v1/account/sessions` payload into `SovereignSessionsSlice`.
 */
export function mapSessionsSlice(raw: any): SovereignSessionsSlice {
  const sessions = (raw.sessions ?? []).map((s: any) => ({
    sessionId: String(s.sessionId ?? s.id ?? ""),
    deviceLabel: s.deviceLabel ?? "",
    browserOs:
      s.browserOs ??
      (`${s.browserFamily ?? ""} • ${s.osFamily ?? ""}`.replace(/^ • | • $/g, "") || "Workstation"),
    ipAddress: s.ipAddress ?? "",
    geoLocation: s.geoLocationLabel ?? s.cityCountry ?? s.geoLocation ?? "",
    asnIsp: s.ispAsn ?? s.asnIsp ?? s.geoCountryCode ?? "",
    latitude: Number(s.latitude ?? 0),
    longitude: Number(s.longitude ?? 0),
    isCurrent: Boolean(s.isCurrentSession ?? s.isCurrent),
    isImpossibleTravelFlagged: Boolean(
      s.riskLevel === "High" || s.isImpossibleTravelAnomaly || s.isImpossibleTravelFlagged,
    ),
    latencyMs: Number(s.latencyMs ?? 0),
    createdAtUtc: s.createdAtUtc ?? "",
    lastActiveAtUtc: s.lastActiveAtUtc ?? s.createdAtUtc ?? "",
  }));
  return {
    sessions,
    impossibleTravelDetected:
      Boolean(raw.impossibleTravelDetected) ||
      sessions.some((s: any) => s.isImpossibleTravelFlagged),
  };
}
