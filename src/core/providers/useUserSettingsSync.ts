/* eslint-disable react-hooks/exhaustive-deps */
"use client";

/**
 * useUserSettingsSync — Typed server-first personal workstation preference sync
 *
 * Syncs server-owned personal preferences against `GET/PUT /api/v1/account/preferences`
 * (`UserPreference`) using `RowVersion` optimistic concurrency (`409` refetch-merge-retry).
 * Device-local/cosmetic appearance settings remain preserved in browser `localStorage`
 * (`STORAGE_KEYS.DASHBOARD_SETTINGS`) without writing legacy `userSettingsJson` or calling
 * `/v1/customization/users/settings`.
 *
 * Edge Cases Handled:
 *   1. FOUC Prevention (optimistic render)
 *   2. Tab Close Data Loss (keepalive fetch)
 *   3. 409 Concurrency Conflict (field-level refetch-merge-retry with fresh RowVersion)
 *   4. Payload Size Guard (8KB soft limit)
 *   5. JWT Expired Before beforeunload (principal+tenant-bound deferred flush)
 *
 * @module core/providers
 */

import {
  createContext,
  createElement,
  useContext,
  useEffect,
  useRef,
  useCallback,
  useState,
  type ReactNode,
} from "react";
import { QueryClientContext, type QueryClient } from "@tanstack/react-query";
import { useAppStore } from "@core/store/useAppStore";
import { useTheme } from "@core/providers/theme-provider";
import { useI18n } from "@core/providers/i18n-provider";
import { STORAGE_KEYS } from "@core/config/storage-keys";
import { IDENTITY_ENDPOINTS } from "@core/config/api-endpoints";
import {
  readPersonalThemeFromStorage,
  readStoredAdaptiveNavModeOrNull,
  writeAdaptiveNavModeToStorage,
  writePersonalThemeToStorage,
} from "@core/common/theme-storage";
import {
  ACCOUNT_PREFERENCES_SYNCED_EVENT,
  SETTINGS_CHANGED_EVENT,
  broadcastAccountPreferencesSynced,
  broadcastSidebarPrefHydrated,
  type AccountPreferencesSyncSnapshot,
  type AccountPreferencesSyncedEventDetail,
} from "@core/common/personal-preferences-sync";
import {
  getActiveTenantContextId,
  getModuleApiService,
  subscribeTenantContextChange,
} from "@core/services/api-factory";
import { buildRequestSecurityHeaders } from "@core/services/api.service";
import { secureTokenService } from "@core/common/secure-token-service";
import { appLogger } from "@core/common/logger";
import { registerContextTransitionCleanupCallback } from "@core/common/session-cleanup-registry";
import {
  consumeDeferredUserSettingsFlush,
  stageDeferredUserSettingsFlush,
  type AccountFontSizeScale,
  type AccountInterfaceDensity,
  type AccountThemeMode,
  type DeferredAccountPreferencesPayload,
} from "./user-settings-deferred-flush";

// ── Constants ──
const DEBOUNCE_MS = 2000;
const DISCRETE_DEBOUNCE_MS = 250;
const MAX_PAYLOAD_BYTES = 8000;
const SAVE_ENDPOINT = IDENTITY_ENDPOINTS.ACCOUNT.PREFERENCES;

const LANGUAGE_CODE_PATTERN = /^[a-z]{2}(?:-[A-Za-z]{2,4})?$/;

const DISCRETE_TOGGLE_FIELDS = new Set<string>([
  "theme",
  "themeMode",
  "language",
  "languageCode",
  "sidebarCollapsed",
  "sidebarCollapsedByDefault",
]);

const LOCAL_TO_SERVER_FIELD_MAP: Record<string, keyof DeferredAccountPreferencesPayload> = {
  highContrast: "highContrastEnabled",
  reducedMotion: "reducedMotionEnabled",
  fontSize: "fontSizeScale",
  spacingSize: "interfaceDensity",
  sidebarCollapsedByDefault: "sidebarCollapsedByDefault",
  sidebarCollapsed: "sidebarCollapsedByDefault",
  theme: "themeMode",
  themeMode: "themeMode",
  language: "languageCode",
  languageCode: "languageCode",
};

const SERVER_TO_LOCAL_FIELDS_MAP: Record<string, readonly string[]> = {
  themeMode: ["theme", "themeMode"],
  languageCode: ["language", "languageCode"],
  sidebarCollapsedByDefault: ["sidebarCollapsed", "sidebarCollapsedByDefault"],
  highContrastEnabled: ["highContrast"],
  reducedMotionEnabled: ["reducedMotion"],
  fontSizeScale: ["fontSize"],
  interfaceDensity: ["spacingSize"],
  density: ["spacingSize"],
};

function resolveStablePrincipalIdentity(
  state: ReturnType<typeof useAppStore.getState>,
): string {
  const user = state.user as
    | (typeof state.user & { tenantCode?: string | null; tenantName?: string | null })
    | null;
  const username = user?.username?.trim().toLowerCase() ?? "";
  // user.id and user.tenantId are random-nonce AES-GCM ciphertexts that rotate
  // on every /auth/user/principal refresh; prefer immutable username + tenantCode
  // and fall back to user.id when username is absent (e.g. minimal test fixtures).
  const principalKey = username || (user?.id ? String(user.id).trim() : "");
  const tenantStable =
    user?.tenantCode?.trim().toUpperCase() ||
    state.tenantCode?.trim().toUpperCase() ||
    user?.tenantName?.trim().toLowerCase() ||
    (user?.tenantId ? "tenant" : "platform");
  return `${state.principalType ?? "none"}::${principalKey}::${tenantStable}`;
}

function syncPreferencesIntoQueryCache(
  queryClient: QueryClient | null,
  dto: AccountPreferencesDto,
): void {
  if (!queryClient) return;
  queryClient.setQueriesData<Record<string, unknown>>(
    { queryKey: ["sovereign-account", "preferences"] },
    (existing) => {
      if (!existing || typeof existing !== "object") return existing;
      const density =
        typeof dto.interfaceDensity === "string"
          ? dto.interfaceDensity
          : typeof existing.density === "string"
            ? existing.density
            : undefined;
      return {
        ...existing,
        ...(dto.themeMode != null ? { themeMode: dto.themeMode } : {}),
        ...(dto.languageCode != null ? { languageCode: dto.languageCode } : {}),
        ...(typeof dto.highContrastEnabled === "boolean"
          ? { highContrastEnabled: dto.highContrastEnabled }
          : {}),
        ...(typeof dto.reducedMotionEnabled === "boolean"
          ? { reducedMotionEnabled: dto.reducedMotionEnabled }
          : {}),
        ...(dto.fontSizeScale != null ? { fontSizeScale: dto.fontSizeScale } : {}),
        ...(density !== undefined ? { density } : {}),
        ...(typeof dto.sidebarCollapsedByDefault === "boolean"
          ? { sidebarCollapsedByDefault: dto.sidebarCollapsedByDefault }
          : {}),
        ...(dto.rowVersion !== undefined ? { rowVersion: dto.rowVersion } : {}),
      };
    },
  );
}

function normalizeSnapshotToDto(
  snapshot: AccountPreferencesSyncSnapshot,
): AccountPreferencesDto {
  return {
    themeMode: snapshot.themeMode,
    languageCode: snapshot.languageCode,
    highContrastEnabled: snapshot.highContrastEnabled,
    reducedMotionEnabled: snapshot.reducedMotionEnabled,
    fontSizeScale: snapshot.fontSizeScale,
    interfaceDensity: snapshot.interfaceDensity ?? snapshot.density,
    sidebarCollapsedByDefault: snapshot.sidebarCollapsedByDefault,
    operatingTimezone: snapshot.operatingTimezone,
    rowVersion: snapshot.rowVersion,
  };
}

const SERVER_SYNCED_FIELDS = new Set<string>([
  "highContrast",
  "reducedMotion",
  "fontSize",
  "spacingSize",
  "sidebarCollapsedByDefault",
  "sidebarCollapsed",
  "theme",
  "themeMode",
  "language",
  "languageCode",
]);

function isImpersonatingSession(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.sessionStorage.getItem(STORAGE_KEYS.IMPERSONATING) === "true";
  } catch {
    return false;
  }
}

function isCurrentUserSettingsSession(signal: AbortSignal, impersonating = false): boolean {
  const state = useAppStore.getState();
  return (
    !signal.aborted &&
    state.isAuthenticated &&
    state.principalType === "user" &&
    Boolean(state.user?.id) &&
    !state.isAuthTransitioning &&
    !state.mustChangePassword &&
    !state.requireMfaEnrollment &&
    isImpersonatingSession() === impersonating
  );
}

function isHttpConflictError(err: unknown): boolean {
  return Boolean(
    err && typeof err === "object" && "status" in err && (err as { status: number }).status === 409,
  );
}

function normalizeServerThemeMode(value: unknown): AccountThemeMode | undefined {
  if (typeof value !== "string") return undefined;
  const normalized = value.trim().toLowerCase();
  if (normalized === "light" || normalized === "dark" || normalized === "system") {
    return normalized;
  }
  return undefined;
}

function normalizeServerLanguage(value: unknown): "en" | "ar" | undefined {
  if (typeof value !== "string") return undefined;
  const normalized = value.trim().toLowerCase();
  if (normalized === "en" || normalized === "ar") {
    return normalized;
  }
  return undefined;
}

interface AccountPreferencesDto {
  themeMode?: string | null;
  languageCode?: string | null;
  highContrastEnabled?: boolean | null;
  reducedMotionEnabled?: boolean | null;
  fontSizeScale?: string | null;
  interfaceDensity?: string | null;
  sidebarCollapsedByDefault?: boolean | null;
  operatingTimezone?: string | null;
  rowVersion?: string | null;
}

function mapFontSizeToScale(value: unknown): AccountFontSizeScale | undefined {
  if (typeof value !== "string") return undefined;
  const normalized = value.trim().toLowerCase();
  if (normalized === "default" || normalized === "medium") return "medium";
  if (
    normalized === "xs" ||
    normalized === "small" ||
    normalized === "large" ||
    normalized === "xl"
  ) {
    return normalized;
  }
  return undefined;
}

function mapScaleToFontSize(value: unknown): AccountFontSizeScale | undefined {
  if (typeof value !== "string") return undefined;
  const normalized = value.trim().toLowerCase();
  if (
    normalized === "xs" ||
    normalized === "small" ||
    normalized === "medium" ||
    normalized === "large" ||
    normalized === "xl"
  ) {
    return normalized;
  }
  return undefined;
}

function mapSpacingToDensity(value: unknown): AccountInterfaceDensity | undefined {
  if (typeof value !== "string") return undefined;
  const normalized = value.trim().toLowerCase();
  if (normalized === "compact" || normalized === "default" || normalized === "comfortable") {
    return normalized;
  }
  if (normalized === "spacious") return "comfortable";
  return undefined;
}

function mapDensityToSpacing(value: unknown): AccountInterfaceDensity | undefined {
  if (typeof value !== "string") return undefined;
  const normalized = value.trim().toLowerCase();
  if (normalized === "compact" || normalized === "default" || normalized === "comfortable") {
    return normalized;
  }
  return undefined;
}

function readThemeModeFromStorage(): AccountThemeMode | undefined {
  return readPersonalThemeFromStorage() ?? undefined;
}

function readLanguageFromStorage(): string | undefined {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.LANGUAGE)?.trim().toLowerCase();
    if (raw && LANGUAGE_CODE_PATTERN.test(raw)) return raw;
  } catch {
    /* ignore restricted storage */
  }
  return undefined;
}

function readSidebarCollapsedFromStorage(): boolean | undefined {
  const adaptiveMode = readStoredAdaptiveNavModeOrNull();
  if (adaptiveMode === "rail") return true;
  if (adaptiveMode === "expanded") return false;
  try {
    const raw = localStorage.getItem("app-storage");
    if (!raw) return undefined;
    const parsed = JSON.parse(raw) as { state?: { sidebarOpen?: unknown } } | null;
    if (typeof parsed?.state?.sidebarOpen === "boolean") {
      return !parsed.state.sidebarOpen;
    }
  } catch {
    /* ignore malformed JSON */
  }
  return undefined;
}

function hasMutationFields(payload: DeferredAccountPreferencesPayload): boolean {
  return Object.keys(payload).some((key) => key !== "rowVersion");
}

function extractPersonalPreferencesPayload(
  changedFields: Set<string>,
  localSettings: Record<string, unknown>,
  rowVersion: string | null,
): DeferredAccountPreferencesPayload {
  const payload: DeferredAccountPreferencesPayload = {};

  if (changedFields.has("highContrast") && typeof localSettings.highContrast === "boolean") {
    payload.highContrastEnabled = localSettings.highContrast;
  }
  if (changedFields.has("reducedMotion") && typeof localSettings.reducedMotion === "boolean") {
    payload.reducedMotionEnabled = localSettings.reducedMotion;
  }
  if (changedFields.has("fontSize")) {
    const scale = mapFontSizeToScale(localSettings.fontSize);
    if (scale) payload.fontSizeScale = scale;
  }
  if (changedFields.has("spacingSize")) {
    const density = mapSpacingToDensity(localSettings.spacingSize);
    if (density) payload.interfaceDensity = density;
  }
  if (changedFields.has("sidebarCollapsedByDefault") || changedFields.has("sidebarCollapsed")) {
    const collapsed = readSidebarCollapsedFromStorage();
    if (typeof collapsed === "boolean") payload.sidebarCollapsedByDefault = collapsed;
  }
  if (changedFields.has("theme") || changedFields.has("themeMode")) {
    const theme = readThemeModeFromStorage();
    if (theme) payload.themeMode = theme;
  }
  if (changedFields.has("language") || changedFields.has("languageCode")) {
    const lang = readLanguageFromStorage();
    if (lang) payload.languageCode = lang;
  }

  if (rowVersion) {
    payload.rowVersion = rowVersion;
  }

  return payload;
}

function applyServerPreferencesToLocalCache(
  server: AccountPreferencesDto,
  skipFields?: ReadonlySet<string>,
): boolean {
  let existing: Record<string, unknown> = {};
  let hadExisting = false;
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.DASHBOARD_SETTINGS);
    if (raw) {
      const parsed = JSON.parse(raw) as unknown;
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        existing = parsed as Record<string, unknown>;
        hadExisting = true;
      }
    }
  } catch {
    existing = {};
  }

  const next: Record<string, unknown> = { ...existing };
  let changed = false;

  if (
    !skipFields?.has("highContrastEnabled") &&
    typeof server.highContrastEnabled === "boolean" &&
    existing.highContrast !== server.highContrastEnabled
  ) {
    next.highContrast = server.highContrastEnabled;
    changed = true;
  }
  if (
    !skipFields?.has("reducedMotionEnabled") &&
    typeof server.reducedMotionEnabled === "boolean" &&
    existing.reducedMotion !== server.reducedMotionEnabled
  ) {
    next.reducedMotion = server.reducedMotionEnabled;
    changed = true;
  }
  const fontSize = mapScaleToFontSize(server.fontSizeScale);
  if (!skipFields?.has("fontSizeScale") && fontSize && existing.fontSize !== fontSize) {
    next.fontSize = fontSize;
    changed = true;
  }
  const spacingSize = mapDensityToSpacing(server.interfaceDensity);
  if (!skipFields?.has("interfaceDensity") && spacingSize && existing.spacingSize !== spacingSize) {
    next.spacingSize = spacingSize;
    changed = true;
  }

  // Coordinate fresh server hydration with tenant _settingsVersion so SettingsProvider does not
  // misclassify newly fetched account preferences as stale (version 0 < tenantVersion).
  let tenantVersion: number | null = null;
  try {
    const tenantRaw = localStorage.getItem(STORAGE_KEYS.PREF_DASHBOARD_SETTINGS);
    if (tenantRaw) {
      const parsedTenant = JSON.parse(tenantRaw) as Record<string, unknown> | null;
      if (
        parsedTenant &&
        typeof parsedTenant === "object" &&
        typeof parsedTenant._settingsVersion === "number"
      ) {
        tenantVersion = parsedTenant._settingsVersion;
      }
    }
  } catch {
    tenantVersion = null;
  }

  let versionMetaChanged = false;
  if (tenantVersion !== null) {
    if (next._basedOnVersion !== tenantVersion) {
      next._basedOnVersion = tenantVersion;
      versionMetaChanged = true;
    }
    if ("_awaitingInitialTenantVersion" in next) {
      delete next._awaitingInitialTenantVersion;
      versionMetaChanged = true;
    }
  } else {
    if (typeof next._basedOnVersion !== "number") {
      next._basedOnVersion = 0;
      versionMetaChanged = true;
    }
    if (next._awaitingInitialTenantVersion !== true) {
      next._awaitingInitialTenantVersion = true;
      versionMetaChanged = true;
    }
  }

  if (changed || versionMetaChanged || !hadExisting) {
    try {
      localStorage.setItem(STORAGE_KEYS.DASHBOARD_SETTINGS, JSON.stringify(next));
    } catch {
      return false;
    }
  }

  return changed || versionMetaChanged;
}

function hydratePersonalOwnersFromServer(
  server: AccountPreferencesDto,
  owners: {
    setTheme: (value: string) => void;
    setLanguage: (lang: "en" | "ar") => void;
    setSidebarOpen: (open: boolean) => void;
  },
  skipFields?: ReadonlySet<string>,
): void {
  if (typeof window === "undefined" || isImpersonatingSession()) return;

  // Hydrate personal theme/language/sidebar owners ONLY — never touch Layer-3 scr_pref_* keys.
  if (!skipFields?.has("themeMode")) {
    const theme = normalizeServerThemeMode(server.themeMode);
    if (theme) {
      const currentTheme = readPersonalThemeFromStorage();
      if (currentTheme !== theme) {
        writePersonalThemeToStorage(theme);
        owners.setTheme(theme);
      }
    }
  }

  if (!skipFields?.has("languageCode")) {
    const lang = normalizeServerLanguage(server.languageCode);
    if (lang) {
      let currentLang: string | null = null;
      try {
        currentLang = localStorage.getItem(STORAGE_KEYS.LANGUAGE);
      } catch {
        currentLang = null;
      }
      if (currentLang !== lang) {
        try {
          localStorage.setItem(STORAGE_KEYS.LANGUAGE, lang);
        } catch {
          /* ignore restricted storage */
        }
        owners.setLanguage(lang);
      }
    }
  }

  if (
    !skipFields?.has("sidebarCollapsedByDefault") &&
    typeof server.sidebarCollapsedByDefault === "boolean"
  ) {
    const desiredOpen = !server.sidebarCollapsedByDefault;
    writeAdaptiveNavModeToStorage(server.sidebarCollapsedByDefault ? "rail" : "expanded");
    broadcastSidebarPrefHydrated(server.sidebarCollapsedByDefault);
    if (useAppStore.getState().sidebarOpen !== desiredOpen) {
      owners.setSidebarOpen(desiredOpen);
    }
  }

  // Hydrate personal ergonomics pre-paint mirrors & DOM attributes (never Layer-3 tenant keys
  // PREF_THEME, PREF_LANG, PREF_SIDEBAR_COLLAPSED).
  if (!skipFields?.has("interfaceDensity")) {
    const density = mapSpacingToDensity(server.interfaceDensity);
    if (density) {
      try {
        localStorage.setItem(STORAGE_KEYS.PREF_DENSITY, density);
      } catch {
        /* ignore restricted storage */
      }
      if (typeof document !== "undefined") {
        document.documentElement.setAttribute("data-density", density);
      }
      if (useAppStore.getState().density !== density) {
        useAppStore.getState().setDensity(density);
      }
    }
  }

  if (
    !skipFields?.has("highContrastEnabled") &&
    typeof server.highContrastEnabled === "boolean"
  ) {
    try {
      localStorage.setItem(
        STORAGE_KEYS.PREF_HIGH_CONTRAST,
        server.highContrastEnabled ? "true" : "false",
      );
    } catch {
      /* ignore restricted storage */
    }
    if (typeof document !== "undefined") {
      if (server.highContrastEnabled) {
        document.documentElement.setAttribute("data-high-contrast", "true");
      } else {
        document.documentElement.removeAttribute("data-high-contrast");
      }
    }
  }

  if (
    !skipFields?.has("reducedMotionEnabled") &&
    typeof server.reducedMotionEnabled === "boolean"
  ) {
    try {
      if (server.reducedMotionEnabled) {
        localStorage.setItem(STORAGE_KEYS.PREF_REDUCED_MOTION, "true");
      } else {
        localStorage.removeItem(STORAGE_KEYS.PREF_REDUCED_MOTION);
      }
    } catch {
      /* ignore restricted storage */
    }
    if (typeof document !== "undefined") {
      if (server.reducedMotionEnabled) {
        document.documentElement.setAttribute("data-reduced-motion", "true");
      } else {
        document.documentElement.removeAttribute("data-reduced-motion");
      }
    }
  }

  if (!skipFields?.has("fontSizeScale")) {
    const fontScale = mapScaleToFontSize(server.fontSizeScale);
    if (fontScale) {
      try {
        localStorage.setItem(STORAGE_KEYS.PREF_FONT_SIZE, fontScale);
      } catch {
        /* ignore restricted storage */
      }
    }
  }

  if (
    !skipFields?.has("operatingTimezone") &&
    typeof server.operatingTimezone === "string" &&
    server.operatingTimezone.trim().length > 0
  ) {
    try {
      localStorage.setItem(STORAGE_KEYS.PREF_TIMEZONE, server.operatingTimezone.trim());
    } catch {
      /* ignore restricted storage */
    }
  }
}

/**
 * Resolve the identity API base URL cleanly for keepalive beforeunload beacons,
 * mirroring api-factory.ts (`VITE_IDENTITY_API_URL` -> `VITE_API_URL` -> `/api`)
 * and refusing stringified `"undefined"` / `"null"` URLs.
 */
function resolveAccountPreferencesSaveUrl(): string | null {
  const candidates = [process.env.VITE_IDENTITY_API_URL, process.env.VITE_API_URL, "/api"];
  const rawBase = candidates
    .map((candidate) => candidate?.trim() ?? "")
    .find((candidate) => {
      if (!candidate) return false;
      const normalized = candidate.toLowerCase();
      return normalized !== "undefined" && normalized !== "null";
    });
  if (!rawBase) return null;

  const base = rawBase.replace(/\/+$/, "");
  const endpoint = SAVE_ENDPOINT.startsWith("/") ? SAVE_ENDPOINT : `/${SAVE_ENDPOINT}`;
  const resolved = `${base}${endpoint}`;
  if (
    resolved.includes("/undefined/") ||
    resolved.startsWith("undefined") ||
    resolved.includes("/null/") ||
    resolved.startsWith("null")
  ) {
    return null;
  }
  return resolved;
}

interface UserSettingsSyncState {
  isSettingsReady: boolean;
  isTransitioning: boolean;
}

const UserSettingsSyncContext = createContext<UserSettingsSyncState | null>(null);

/**
 * Persistent provider that keeps typed personal preference synchronization mounted
 * across shell transitions (`/users` ↔ `/hub` ↔ `/account/preferences`) so pending
 * topbar/sidebar saves never cancel during route navigation.
 */
export function UserSettingsSyncProvider({ children }: { children: ReactNode }) {
  const syncState = useUserSettingsSyncRuntime(true);
  return createElement(UserSettingsSyncContext.Provider, { value: syncState }, children);
}

/**
 * Hook that reads the shared {@link UserSettingsSyncProvider} status when mounted
 * inside it, or runs the sync runtime locally when mounted standalone (e.g. unit tests).
 */
export function useUserSettingsSync(): UserSettingsSyncState {
  const shared = useContext(UserSettingsSyncContext);
  const local = useUserSettingsSyncRuntime(shared === null);
  return shared ?? local;
}

function useUserSettingsSyncRuntime(enabled: boolean): UserSettingsSyncState {
  const isAuthenticated = useAppStore((s) => s.isAuthenticated);
  const setSidebarOpen = useAppStore((s) => s.setSidebarOpen);
  const queryClient = useContext(QueryClientContext) ?? null;
  const { setTheme } = useTheme();
  const { setLanguage } = useI18n();

  const [hasToken, setHasToken] = useState(() => secureTokenService.hasToken());
  const [contextRevision, setContextRevision] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    const unsubscribe = secureTokenService.subscribe(() => {
      setHasToken(secureTokenService.hasToken());
    });
    return unsubscribe;
  }, [enabled]);

  const [hasInitialCache] = useState(() => {
    if (typeof window === "undefined") return true;
    try {
      return !!localStorage.getItem(STORAGE_KEYS.DASHBOARD_SETTINGS);
    } catch {
      return true;
    }
  });
  const [isSettingsReady, setIsSettingsReady] = useState(hasInitialCache);
  const [isTransitioning, setIsTransitioning] = useState(!hasInitialCache);

  const syncController = useRef<AbortController | null>(null);
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hasPendingChanges = useRef(false);
  const latestPayload = useRef<DeferredAccountPreferencesPayload | null>(null);
  const rowVersionRef = useRef<string | null>(null);
  const mutationGenRef = useRef(0);
  const pendingFieldGenerations = useRef<Map<string, number>>(new Map());
  const latestSentGenerations = useRef<Map<string, number>>(new Map());
  const ownersRef = useRef({ setTheme, setLanguage, setSidebarOpen });
  useEffect(() => {
    ownersRef.current = { setTheme, setLanguage, setSidebarOpen };
  }, [setTheme, setLanguage, setSidebarOpen]);

  const getSyncSignal = useCallback(() => {
    syncController.current ??= new AbortController();
    return syncController.current.signal;
  }, []);

  useEffect(() => {
    if (!enabled) return;
    // These callbacks run synchronously before the new context can use pending edits.
    const resetSync = () => {
      syncController.current?.abort();
      syncController.current = null;
      if (debounceTimer.current) clearTimeout(debounceTimer.current);
      debounceTimer.current = null;
      rowVersionRef.current = null;
      pendingFieldGenerations.current.clear();
      latestSentGenerations.current.clear();
      latestPayload.current = null;
      hasPendingChanges.current = false;
    };
    const invalidateSync = () => {
      resetSync();
      setContextRevision((revision) => revision + 1);
    };
    const unregisterTransition = registerContextTransitionCleanupCallback(invalidateSync);
    const unsubscribeTenant = subscribeTenantContextChange(invalidateSync);
    const unsubscribeStore = useAppStore.subscribe((state, previous) => {
      if (
        resolveStablePrincipalIdentity(state) !== resolveStablePrincipalIdentity(previous) ||
        state.isAuthenticated !== previous.isAuthenticated ||
        state.isAuthTransitioning !== previous.isAuthTransitioning ||
        state.mustChangePassword !== previous.mustChangePassword ||
        state.requireMfaEnrollment !== previous.requireMfaEnrollment
      ) {
        invalidateSync();
      }
    });
    return () => {
      unregisterTransition();
      unsubscribeTenant();
      unsubscribeStore();
      resetSync();
    };
  }, [enabled]);

  const acknowledgeSentFields = useCallback((sentGenerations: Map<string, number>) => {
    for (const [field, sentGen] of sentGenerations.entries()) {
      if ((pendingFieldGenerations.current.get(field) ?? 0) <= sentGen) {
        pendingFieldGenerations.current.delete(field);
      }
    }
    hasPendingChanges.current = pendingFieldGenerations.current.size > 0;
  }, []);

  // ── Load typed preferences from /api/v1/account/preferences (with deferred flush check) ──
  const loadUserSettings = useCallback(async (signal: AbortSignal) => {
    const impersonating = isImpersonatingSession();
    const isCurrent = () => isCurrentUserSettingsSession(signal, impersonating);
    if (!isCurrent()) {
      const state = useAppStore.getState();
      if (
        !signal.aborted &&
        state.isAuthenticated &&
        state.principalType === "customer_account" &&
        !state.isAuthTransitioning &&
        !state.mustChangePassword &&
        !state.requireMfaEnrollment
      ) {
        setIsSettingsReady(true);
        setIsTransitioning(false);
      }
      return;
    }

    const hasCache = !!localStorage.getItem(STORAGE_KEYS.DASHBOARD_SETTINGS);
    if (!hasCache) {
      setIsTransitioning(true);
    }

    const unsavedReplayFields = new Set<string>();

    try {
      const api = getModuleApiService("IDENTITY");

      // Edge Case 5: Flush principal+tenant-bound deferred typed payload from prior tab close (LS-01)
      const pendingFlush = impersonating ? null : consumeDeferredUserSettingsFlush();
      if (pendingFlush && hasMutationFields(pendingFlush)) {
        let flushBody: DeferredAccountPreferencesPayload = pendingFlush;
        try {
          if (!flushBody.rowVersion) {
            const current = await api.get<AccountPreferencesDto>(SAVE_ENDPOINT, undefined, signal);
            if (!isCurrent()) return;
            flushBody = {
              ...pendingFlush,
              ...(current?.rowVersion ? { rowVersion: current.rowVersion } : {}),
            };
          }
          const updated = await api.put<AccountPreferencesDto>(SAVE_ENDPOINT, flushBody, signal);
          if (!isCurrent()) return;
          if (updated?.rowVersion !== undefined) {
            rowVersionRef.current = updated.rowVersion ?? null;
          }
          appLogger.info("Deferred preferences flush successful — cleared PENDING_SETTINGS_FLUSH");
        } catch (flushErr) {
          if (!isCurrent()) return;
          if (isHttpConflictError(flushErr)) {
            try {
              const fresh = await api.get<AccountPreferencesDto>(SAVE_ENDPOINT, undefined, signal);
              if (!isCurrent()) return;
              const retryBody: DeferredAccountPreferencesPayload = { ...pendingFlush };
              if (fresh?.rowVersion) {
                retryBody.rowVersion = fresh.rowVersion;
              } else {
                delete retryBody.rowVersion;
              }
              const retried = await api.put<AccountPreferencesDto>(
                SAVE_ENDPOINT,
                retryBody,
                signal,
              );
              if (!isCurrent()) return;
              if (retried?.rowVersion !== undefined) {
                rowVersionRef.current = retried.rowVersion ?? null;
              }
              appLogger.info("Deferred preferences flush 409 resolved via refetch-and-retry");
            } catch (retryErr) {
              if (!isCurrent()) return;
              stageDeferredUserSettingsFlush(pendingFlush);
              for (const key of Object.keys(pendingFlush)) {
                if (key !== "rowVersion") unsavedReplayFields.add(key);
              }
              appLogger.warn(
                "Deferred preferences flush 409 retry failed — re-staged envelope",
                retryErr,
              );
            }
          } else {
            stageDeferredUserSettingsFlush(pendingFlush);
            for (const key of Object.keys(pendingFlush)) {
              if (key !== "rowVersion") unsavedReplayFields.add(key);
            }
            appLogger.warn("Deferred preferences flush failed — re-staged envelope", flushErr);
          }
        }
      }

      const response = await api.get<AccountPreferencesDto>(SAVE_ENDPOINT, undefined, signal);
      if (!isCurrent()) return;
      if (response) {
        rowVersionRef.current = response.rowVersion ?? null;
        // Protect both replayed deferred edits and any in-flight/pending local toggles
        // from being overwritten by a stale GET response.
        const protectedFields = new Set<string>(unsavedReplayFields);
        for (const pendingLocalField of pendingFieldGenerations.current.keys()) {
          const mappedServerField = LOCAL_TO_SERVER_FIELD_MAP[pendingLocalField];
          if (mappedServerField) {
            protectedFields.add(mappedServerField);
          }
        }
        const skipFields = protectedFields.size > 0 ? protectedFields : undefined;
        const updatedCache = applyServerPreferencesToLocalCache(response, skipFields);
        hydratePersonalOwnersFromServer(response, ownersRef.current, skipFields);
        if (!skipFields) {
          syncPreferencesIntoQueryCache(queryClient, response);
          broadcastAccountPreferencesSynced({
            preferences: response,
            source: "sync-hook",
          });
        }
        if (updatedCache) {
          window.dispatchEvent(new Event("user-settings-loaded"));
          appLogger.info("Personal preferences reconciled from /account/preferences");
        }
      }
    } catch (err) {
      if (isCurrent()) {
        appLogger.warn("Failed to fetch personal preferences from /account/preferences", err);
      }
    } finally {
      if (isCurrent()) {
        setIsSettingsReady(true);
        if (!hasCache && typeof requestAnimationFrame === "function") {
          requestAnimationFrame(() => {
            if (isCurrent()) setIsTransitioning(false);
          });
        } else {
          setIsTransitioning(false);
        }
      }
    }
  }, []);

  // ── Save typed personal preferences to /api/v1/account/preferences (debounced) ──
  const saveToServer = useCallback(
    async (
      payload: DeferredAccountPreferencesPayload,
      sentGenerations: Map<string, number>,
      signal: AbortSignal,
    ) => {
      if (!isCurrentUserSettingsSession(signal)) return;
      if (!hasMutationFields(payload)) {
        acknowledgeSentFields(sentGenerations);
        return;
      }

      const bodyWithVersion: DeferredAccountPreferencesPayload = {
        ...payload,
        ...(rowVersionRef.current ? { rowVersion: rowVersionRef.current } : {}),
      };

      const serialized = JSON.stringify(bodyWithVersion);
      const payloadSize = new Blob([serialized]).size;
      if (payloadSize > MAX_PAYLOAD_BYTES) {
        window.dispatchEvent(
          new CustomEvent("user-settings-size-error", {
            detail: {
              message: `Settings payload too large (${Math.round(payloadSize / 1024)}KB / ${MAX_PAYLOAD_BYTES / 1000}KB limit). Some settings may not be saved.`,
            },
          }),
        );
        appLogger.error(`Preferences payload exceeds ${MAX_PAYLOAD_BYTES}B limit: ${payloadSize}B`);
        return;
      }

      try {
        const api = getModuleApiService("IDENTITY");
        const updated = await api.put<AccountPreferencesDto>(
          SAVE_ENDPOINT,
          bodyWithVersion,
          signal,
        );
        if (!isCurrentUserSettingsSession(signal)) return;
        if (updated?.rowVersion !== undefined) {
          rowVersionRef.current = updated.rowVersion ?? null;
        }
        acknowledgeSentFields(sentGenerations);
        const syncedSnapshot: AccountPreferencesDto = {
          ...(updated && typeof updated === "object" ? updated : {}),
          ...bodyWithVersion,
          rowVersion: updated?.rowVersion ?? rowVersionRef.current,
        };
        syncPreferencesIntoQueryCache(queryClient, syncedSnapshot);
        broadcastAccountPreferencesSynced({
          preferences: syncedSnapshot,
          source: "sync-hook",
        });
        appLogger.info("Personal preferences synced to /account/preferences");
      } catch (err: unknown) {
        if (!isCurrentUserSettingsSession(signal)) return;
        // Edge Case 3: 409 Concurrency Conflict — refetch fresh RowVersion & merge changed personal fields
        if (isHttpConflictError(err)) {
          try {
            const api = getModuleApiService("IDENTITY");
            const serverResponse = await api.get<AccountPreferencesDto>(
              SAVE_ENDPOINT,
              undefined,
              signal,
            );
            if (!isCurrentUserSettingsSession(signal)) return;
            if (serverResponse) {
              rowVersionRef.current = serverResponse.rowVersion ?? null;
              const mergedBody: DeferredAccountPreferencesPayload = {
                ...bodyWithVersion,
                ...(serverResponse.rowVersion ? { rowVersion: serverResponse.rowVersion } : {}),
              };
              const overriddenFields = Object.keys(bodyWithVersion).filter(
                (key) => key !== "rowVersion",
              );

              const retryUpdated = await api.put<AccountPreferencesDto>(
                SAVE_ENDPOINT,
                mergedBody,
                signal,
              );
              if (!isCurrentUserSettingsSession(signal)) return;
              if (retryUpdated?.rowVersion !== undefined) {
                rowVersionRef.current = retryUpdated.rowVersion ?? null;
              }
              const mergedServerState: AccountPreferencesDto = {
                ...serverResponse,
                ...mergedBody,
                ...(retryUpdated?.rowVersion !== undefined
                  ? { rowVersion: retryUpdated.rowVersion }
                  : {}),
              };
              if (applyServerPreferencesToLocalCache(mergedServerState)) {
                window.dispatchEvent(new Event("user-settings-loaded"));
              }
              hydratePersonalOwnersFromServer(mergedServerState, ownersRef.current);
              syncPreferencesIntoQueryCache(queryClient, mergedServerState);
              broadcastAccountPreferencesSynced({
                preferences: mergedServerState,
                source: "sync-hook",
              });

              acknowledgeSentFields(sentGenerations);

              if (overriddenFields.length > 0) {
                window.dispatchEvent(
                  new CustomEvent("user-settings-conflict", {
                    detail: {
                      message: `Updated from another session: ${overriddenFields.join(", ")}`,
                      fields: overriddenFields,
                    },
                  }),
                );
              }

              appLogger.info(
                "409 resolved with typed /account/preferences merge",
                overriddenFields,
              );
            }
          } catch (mergeErr) {
            if (!isCurrentUserSettingsSession(signal)) return;
            appLogger.error("Failed to resolve 409 conflict — local changes may be lost", mergeErr);
          }
        } else {
          appLogger.error("Failed to sync personal preferences to /account/preferences", err);
        }
      }
    },
    [acknowledgeSentFields],
  );

  // ── Listen for SettingsProvider and chrome switcher changes ──
  useEffect(() => {
    if (!enabled || !isAuthenticated) return;

    const handleSettingsChanged = (e: Event) => {
      const customEvent = e as CustomEvent<{
        changedField?: string | null;
        changedFields?: string[];
        source?: string;
      }>;
      const changedFields =
        customEvent.detail?.changedFields && customEvent.detail.changedFields.length > 0
          ? customEvent.detail.changedFields
          : customEvent.detail?.changedField
            ? [customEvent.detail.changedField]
            : [];
      const source = customEvent.detail?.source;

      if (changedFields.length === 0 || (source !== undefined && source !== "user")) return;

      const signal = getSyncSignal();
      if (!isCurrentUserSettingsSession(signal)) return;

      const syncedChangedFields = changedFields.filter((field) => SERVER_SYNCED_FIELDS.has(field));
      if (syncedChangedFields.length === 0) return;

      const gen = ++mutationGenRef.current;
      for (const field of syncedChangedFields) {
        pendingFieldGenerations.current.set(field, gen);
      }

      // Personal chrome keys (scr_theme, scr_lang, scr_nav_mode) live outside
      // scr_dash_settings, so never drop an edit when DASHBOARD_SETTINGS is absent.
      let parsedSettings: Record<string, unknown> = {};
      try {
        const rawSettings = localStorage.getItem(STORAGE_KEYS.DASHBOARD_SETTINGS);
        if (rawSettings) {
          const parsed = JSON.parse(rawSettings) as unknown;
          if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
            parsedSettings = parsed as Record<string, unknown>;
          }
        }
      } catch {
        parsedSettings = {};
      }

      const activeFieldSet = new Set(pendingFieldGenerations.current.keys());
      const typedPayload = extractPersonalPreferencesPayload(
        activeFieldSet,
        parsedSettings,
        rowVersionRef.current,
      );

      // Purely device-local/cosmetic fields stay in localStorage with zero wasted network calls
      if (!hasMutationFields(typedPayload)) {
        return;
      }

      const sentGenerations = new Map(pendingFieldGenerations.current);
      latestPayload.current = typedPayload;
      latestSentGenerations.current = sentGenerations;
      hasPendingChanges.current = true;

      const allDiscreteToggles = Array.from(activeFieldSet).every((field) =>
        DISCRETE_TOGGLE_FIELDS.has(field),
      );
      const delayMs = allDiscreteToggles ? DISCRETE_DEBOUNCE_MS : DEBOUNCE_MS;

      if (debounceTimer.current) clearTimeout(debounceTimer.current);
      debounceTimer.current = setTimeout(() => {
        debounceTimer.current = null;
        if (latestPayload.current) {
          void saveToServer(latestPayload.current, new Map(latestSentGenerations.current), signal);
        }
      }, delayMs);
    };

    window.addEventListener(SETTINGS_CHANGED_EVENT, handleSettingsChanged);
    return () => {
      window.removeEventListener(SETTINGS_CHANGED_EVENT, handleSettingsChanged);
      if (debounceTimer.current) clearTimeout(debounceTimer.current);
    };
  }, [enabled, isAuthenticated, getSyncSignal, saveToServer]);

  // ── Listen for saves made inside /account/preferences ──
  useEffect(() => {
    if (!enabled || !isAuthenticated) return;

    const handleAccountSynced = (event: Event) => {
      const detail = (event as CustomEvent<AccountPreferencesSyncedEventDetail>).detail;
      if (!detail || detail.source !== "account-view" || !detail.preferences) return;

      const normalized = normalizeSnapshotToDto(detail.preferences);
      if (normalized.rowVersion !== undefined) {
        rowVersionRef.current = normalized.rowVersion ?? null;
      }

      let parsedSettings: Record<string, unknown> = {};
      try {
        const rawSettings = localStorage.getItem(STORAGE_KEYS.DASHBOARD_SETTINGS);
        if (rawSettings) {
          const parsed = JSON.parse(rawSettings) as unknown;
          if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
            parsedSettings = parsed as Record<string, unknown>;
          }
        }
      } catch {
        parsedSettings = {};
      }

      const normalizeIncomingValue = (
        key: keyof DeferredAccountPreferencesPayload,
        rawVal: unknown,
      ): unknown => {
        if (rawVal === undefined || rawVal === null) return undefined;
        switch (key) {
          case "themeMode":
            return normalizeServerThemeMode(rawVal);
          case "languageCode":
            return typeof rawVal === "string" ? rawVal.trim().toLowerCase() : undefined;
          case "fontSizeScale":
            return mapScaleToFontSize(rawVal);
          case "interfaceDensity":
            return mapDensityToSpacing(rawVal);
          default:
            return rawVal;
        }
      };

      const prevPayload = latestPayload.current;
      const currentPendingKeys = new Set(pendingFieldGenerations.current.keys());
      const currentPendingValues =
        currentPendingKeys.size > 0
          ? extractPersonalPreferencesPayload(currentPendingKeys, parsedSettings, null)
          : {};
      const preservedSkipFields = new Set<string>();
      const processedCanonicalKeys = new Set<string>();

      // Only acknowledge pending local fields when the incoming account snapshot actually
      // matches the pending local value; otherwise preserve the newer/different local edit.
      for (const [snapshotKey, localFields] of Object.entries(SERVER_TO_LOCAL_FIELDS_MAP)) {
        const canonicalKey = (
          snapshotKey === "density" ? "interfaceDensity" : snapshotKey
        ) as keyof DeferredAccountPreferencesPayload;
        if (canonicalKey === "rowVersion" || processedCanonicalKeys.has(canonicalKey)) continue;
        processedCanonicalKeys.add(canonicalKey);

        const isPending = localFields.some((localField) =>
          pendingFieldGenerations.current.has(localField),
        );
        if (!isPending) continue;

        const incomingVal = normalizeIncomingValue(
          canonicalKey,
          normalized[canonicalKey as keyof AccountPreferencesDto],
        );
        const pendingVal =
          currentPendingValues[canonicalKey] !== undefined
            ? currentPendingValues[canonicalKey]
            : prevPayload?.[canonicalKey];

        if (incomingVal !== undefined && pendingVal !== undefined && incomingVal === pendingVal) {
          for (const localField of localFields) {
            pendingFieldGenerations.current.delete(localField);
          }
        } else {
          preservedSkipFields.add(canonicalKey);
        }
      }

      hasPendingChanges.current = pendingFieldGenerations.current.size > 0;
      if (!hasPendingChanges.current) {
        latestPayload.current = null;
        latestSentGenerations.current = new Map();
        if (debounceTimer.current) {
          clearTimeout(debounceTimer.current);
          debounceTimer.current = null;
        }
      } else {
        const remainingKeys = new Set(pendingFieldGenerations.current.keys());
        const rebuiltPayload = extractPersonalPreferencesPayload(
          remainingKeys,
          parsedSettings,
          rowVersionRef.current,
        );
        const nextPayload: DeferredAccountPreferencesPayload = {};
        for (const key of preservedSkipFields) {
          const typedKey = key as keyof DeferredAccountPreferencesPayload;
          const preservedVal =
            rebuiltPayload[typedKey] !== undefined
              ? rebuiltPayload[typedKey]
              : prevPayload?.[typedKey];
          if (preservedVal !== undefined) {
            (nextPayload as Record<string, unknown>)[typedKey] = preservedVal;
          }
        }
        if (rowVersionRef.current) {
          nextPayload.rowVersion = rowVersionRef.current;
        }
        latestPayload.current = nextPayload;
        latestSentGenerations.current = new Map(pendingFieldGenerations.current);
      }

      if (
        typeof normalized.operatingTimezone === "string" &&
        normalized.operatingTimezone.trim().length > 0
      ) {
        try {
          localStorage.setItem(STORAGE_KEYS.PREF_TIMEZONE, normalized.operatingTimezone.trim());
        } catch {
          /* ignore restricted storage */
        }
      }

      if (applyServerPreferencesToLocalCache(normalized, preservedSkipFields)) {
        window.dispatchEvent(new Event("user-settings-loaded"));
      }
    };

    window.addEventListener(ACCOUNT_PREFERENCES_SYNCED_EVENT, handleAccountSynced);
    return () => {
      window.removeEventListener(ACCOUNT_PREFERENCES_SYNCED_EVENT, handleAccountSynced);
    };
  }, [enabled, isAuthenticated]);

  // ── Initial load on authentication & token availability ──
  useEffect(() => {
    if (enabled && isAuthenticated && hasToken) {
      const signal = getSyncSignal();
      queueMicrotask(() => {
        void loadUserSettings(signal);
      });
    }
  }, [enabled, isAuthenticated, hasToken, contextRevision, getSyncSignal, loadUserSettings]);

  // ── Edge Case 2 & 5: beforeunload flush ──
  useEffect(() => {
    if (!enabled || !isAuthenticated) return;

    const handleBeforeUnload = () => {
      if (!hasPendingChanges.current || !latestPayload.current) return;
      const signal = getSyncSignal();
      if (!isCurrentUserSettingsSession(signal) || !hasMutationFields(latestPayload.current))
        return;

      const tenantContextId = getActiveTenantContextId();
      if (debounceTimer.current) clearTimeout(debounceTimer.current);

      const pendingWithVersion: DeferredAccountPreferencesPayload = {
        ...latestPayload.current,
        ...(rowVersionRef.current ? { rowVersion: rowVersionRef.current } : {}),
      };
      const payloadBody = JSON.stringify(pendingWithVersion);
      const url = resolveAccountPreferencesSaveUrl();
      if (!url) {
        stageDeferredUserSettingsFlush(pendingWithVersion);
        return;
      }

      const token = secureTokenService.getAccessToken();
      if (!isCurrentUserSettingsSession(signal)) return;

      if (token) {
        try {
          fetch(url, {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
              ...buildRequestSecurityHeaders({
                tenantContextId,
                isMutating: true,
              }),
            },
            credentials: "include",
            body: payloadBody,
            keepalive: true,
          });
        } catch {
          stageDeferredUserSettingsFlush(pendingWithVersion);
        }
      } else {
        stageDeferredUserSettingsFlush(pendingWithVersion);
        appLogger.warn(
          "beforeunload: JWT expired — typed preferences stored for deferred flush on next login",
        );
      }

      hasPendingChanges.current = false;
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [enabled, isAuthenticated, getSyncSignal]);

  return { isSettingsReady, isTransitioning };
}
