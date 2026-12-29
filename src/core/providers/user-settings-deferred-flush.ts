/**
 * Principal- & Tenant-Bound Deferred Account Preferences Flush Envelope (`LS-01`)
 *
 * When a browser tab closes (`beforeunload`) after the in-memory JWT has expired,
 * pending typed personal preference edits are staged in `localStorage[STORAGE_KEYS.PENDING_SETTINGS_FLUSH]`
 * so they can be flushed once the SAME principal re-authenticates in the SAME tenant scope.
 *
 * Security Invariant:
 * Raw unscoped JSON, legacy `userSettingsJson` envelopes, or envelopes belonging to a different
 * `principalId` or `tenantId` MUST NEVER be `PUT` under another user's or tenant's bearer session;
 * mismatches are discarded immediately on read.
 */

import { STORAGE_KEYS } from "@core/config/storage-keys";
import { getActiveTenantContextId } from "@core/services/api-factory";
import { useAppStore } from "@core/store/useAppStore";

const DEFERRED_FLUSH_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const FUTURE_CLOCK_SKEW_MS = 5 * 60 * 1000;

export type AccountThemeMode = "light" | "dark" | "system";
export type AccountFontSizeScale = "xs" | "small" | "medium" | "large" | "xl";
export type AccountInterfaceDensity = "compact" | "default" | "comfortable";

export interface DeferredAccountPreferencesPayload {
  themeMode?: AccountThemeMode;
  languageCode?: string;
  highContrastEnabled?: boolean;
  reducedMotionEnabled?: boolean;
  fontSizeScale?: AccountFontSizeScale;
  interfaceDensity?: AccountInterfaceDensity;
  sidebarCollapsedByDefault?: boolean;
  rowVersion?: string | null;
}

export interface DeferredUserSettingsEnvelope {
  __scripeDeferredFlushV2: true;
  principalType: "user";
  principalId: string;
  principalUsername?: string | null;
  tenantId: string | null;
  tenantCode?: string | null;
  preferences: DeferredAccountPreferencesPayload;
  savedAt: number;
}

const ALLOWED_THEME_MODES = new Set<string>(["light", "dark", "system"]);
const ALLOWED_FONT_SIZE_SCALES = new Set<string>(["xs", "small", "medium", "large", "xl"]);
const ALLOWED_DENSITIES = new Set<string>(["compact", "default", "comfortable"]);
const LANGUAGE_CODE_PATTERN = /^[a-z]{2}(?:-[A-Za-z]{2,4})?$/;

function sanitizeDeferredPreferences(raw: unknown): DeferredAccountPreferencesPayload | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const candidate = raw as Record<string, unknown>;
  const cleaned: DeferredAccountPreferencesPayload = {};

  if (typeof candidate.themeMode === "string" && ALLOWED_THEME_MODES.has(candidate.themeMode)) {
    cleaned.themeMode = candidate.themeMode as AccountThemeMode;
  }
  if (
    typeof candidate.languageCode === "string" &&
    LANGUAGE_CODE_PATTERN.test(candidate.languageCode.trim())
  ) {
    cleaned.languageCode = candidate.languageCode.trim().toLowerCase();
  }
  if (typeof candidate.highContrastEnabled === "boolean") {
    cleaned.highContrastEnabled = candidate.highContrastEnabled;
  }
  if (typeof candidate.reducedMotionEnabled === "boolean") {
    cleaned.reducedMotionEnabled = candidate.reducedMotionEnabled;
  }
  if (
    typeof candidate.fontSizeScale === "string" &&
    ALLOWED_FONT_SIZE_SCALES.has(candidate.fontSizeScale)
  ) {
    cleaned.fontSizeScale = candidate.fontSizeScale as AccountFontSizeScale;
  }
  if (
    typeof candidate.interfaceDensity === "string" &&
    ALLOWED_DENSITIES.has(candidate.interfaceDensity)
  ) {
    cleaned.interfaceDensity = candidate.interfaceDensity as AccountInterfaceDensity;
  }
  if (typeof candidate.sidebarCollapsedByDefault === "boolean") {
    cleaned.sidebarCollapsedByDefault = candidate.sidebarCollapsedByDefault;
  }
  if (typeof candidate.rowVersion === "string" && candidate.rowVersion.trim().length > 0) {
    cleaned.rowVersion = candidate.rowVersion.trim();
  }

  const hasMutationField = Object.keys(cleaned).some((key) => key !== "rowVersion");
  return hasMutationField ? cleaned : null;
}

function resolveCurrentPrincipalAndTenant(): {
  principalType: "user" | null;
  principalId: string | null;
  principalUsername: string | null;
  tenantId: string | null;
  tenantCode: string | null;
  activeContextTenantId: string | null;
} {
  const state = useAppStore.getState();
  const principalType = state.isAuthenticated && state.principalType === "user" ? "user" : null;
  const rawUserId = state?.user?.id;
  const principalId =
    rawUserId !== undefined && rawUserId !== null && String(rawUserId).trim().length > 0
      ? String(rawUserId).trim()
      : null;
  const rawUsername =
    typeof state?.user?.username === "string" && state.user.username.trim().length > 0
      ? state.user.username.trim().toLowerCase()
      : null;
  const activeContextTenantId = getActiveTenantContextId()?.trim() || null;
  const userTenantId =
    typeof state?.user?.tenantId === "string" && state.user.tenantId.trim().length > 0
      ? state.user.tenantId.trim()
      : null;
  const rawUserTenantCode = (state?.user as { tenantCode?: string | null } | null)?.tenantCode;
  const rawStoreTenantCode = state?.tenantCode;
  const isDrilledIntoOtherTenant = Boolean(
    activeContextTenantId && activeContextTenantId !== userTenantId,
  );
  const tenantCode = isDrilledIntoOtherTenant
    ? null
    : (typeof rawUserTenantCode === "string" && rawUserTenantCode.trim()) ||
      (typeof rawStoreTenantCode === "string" && rawStoreTenantCode.trim()) ||
      null;
  const tenantId = activeContextTenantId ?? userTenantId ?? null;
  return {
    principalType,
    principalId,
    principalUsername: rawUsername,
    tenantId: tenantId?.trim() || null,
    tenantCode: tenantCode ? tenantCode.toUpperCase() : null,
    activeContextTenantId,
  };
}

/**
 * Stages typed personal preference updates in `localStorage` bound to the active principal and tenant scope.
 * Refuses to stage when no authenticated principal ID is present or no valid typed fields exist.
 */
export function stageDeferredUserSettingsFlush(
  preferences: DeferredAccountPreferencesPayload,
): boolean {
  if (typeof window === "undefined") return false;
  const sanitized = sanitizeDeferredPreferences(preferences);
  if (!sanitized) return false;
  const { principalType, principalId, principalUsername, tenantId, tenantCode } =
    resolveCurrentPrincipalAndTenant();
  if (!principalType || !principalId) return false;

  const envelope: DeferredUserSettingsEnvelope = {
    __scripeDeferredFlushV2: true,
    principalType,
    principalId,
    ...(principalUsername ? { principalUsername } : {}),
    tenantId,
    ...(tenantCode ? { tenantCode } : {}),
    preferences: sanitized,
    savedAt: Date.now(),
  };

  try {
    window.localStorage.setItem(STORAGE_KEYS.PENDING_SETTINGS_FLUSH, JSON.stringify(envelope));
    return true;
  } catch {
    return false;
  }
}

/**
 * Reads and immediately clears `PENDING_SETTINGS_FLUSH`, returning typed preferences ONLY
 * when its principal family, ID (or stable username across AES-GCM ciphertext rotation)
 * and tenant match the current authenticated session within TTL.
 */
export function consumeDeferredUserSettingsFlush(): DeferredAccountPreferencesPayload | null {
  if (typeof window === "undefined") return null;

  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(STORAGE_KEYS.PENDING_SETTINGS_FLUSH);
  } catch {
    return null;
  }
  if (!raw) return null;

  try {
    window.localStorage.removeItem(STORAGE_KEYS.PENDING_SETTINGS_FLUSH);
  } catch {
    // Ignore storage removal errors
  }

  const {
    principalType,
    principalId,
    principalUsername,
    tenantId,
    tenantCode,
    activeContextTenantId,
  } = resolveCurrentPrincipalAndTenant();
  if (!principalType || !principalId) return null;

  try {
    const parsed = JSON.parse(raw) as Partial<DeferredUserSettingsEnvelope> | null;
    if (
      !parsed ||
      typeof parsed !== "object" ||
      parsed.__scripeDeferredFlushV2 !== true ||
      parsed.principalType !== "user" ||
      (parsed.tenantId !== null &&
        (typeof parsed.tenantId !== "string" || parsed.tenantId.trim().length === 0)) ||
      typeof parsed.principalId !== "string" ||
      typeof parsed.savedAt !== "number"
    ) {
      return null;
    }

    const now = Date.now();
    if (
      parsed.savedAt <= 0 ||
      parsed.savedAt > now + FUTURE_CLOCK_SKEW_MS ||
      now - parsed.savedAt > DEFERRED_FLUSH_TTL_MS
    ) {
      return null;
    }

    if (parsed.principalType !== principalType) {
      return null;
    }

    const envelopeUsername =
      typeof parsed.principalUsername === "string" && parsed.principalUsername.trim().length > 0
        ? parsed.principalUsername.trim().toLowerCase()
        : null;
    const principalMatches =
      envelopeUsername && principalUsername
        ? envelopeUsername === principalUsername
        : parsed.principalId.trim() === principalId;
    if (!principalMatches) {
      return null;
    }

    const envelopeTenantId =
      typeof parsed.tenantId === "string" ? parsed.tenantId.trim() : parsed.tenantId;
    const envelopeTenantCode =
      typeof parsed.tenantCode === "string" && parsed.tenantCode.trim().length > 0
        ? parsed.tenantCode.trim().toUpperCase()
        : null;

    let tenantMatches = false;
    if (activeContextTenantId) {
      tenantMatches = envelopeTenantId === tenantId;
    } else if (envelopeTenantId === tenantId) {
      tenantMatches = true;
    } else if (
      envelopeTenantId !== null &&
      tenantId !== null &&
      envelopeTenantCode &&
      tenantCode
    ) {
      tenantMatches = envelopeTenantCode === tenantCode;
    }
    if (!tenantMatches) {
      return null;
    }

    return sanitizeDeferredPreferences(parsed.preferences);
  } catch {
    return null;
  }
}
